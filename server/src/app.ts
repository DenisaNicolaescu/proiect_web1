// The Fastify app, without listening, so tests use inject() with the test database and a fixed clock.
// A server error (5xx) reaches the visitor only as a generic 500; the real error goes to the log (D-039).
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import type pg from 'pg';
import type { Mail } from './accounts/mail.js';
import { adminRoutes } from './admin/routes.js';
import { authRoutes } from './accounts/routes.js';
import { engagementRoutes } from './engagement/routes.js';
import { exportRoutes } from './export/routes.js';
import { mergeRoutes } from './merge/routes.js';
import { notificationRoutes } from './notifications/routes.js';
import { reportRoutes } from './reports/routes.js';
import { sesizariRoutes } from './sesizari/routes.js';
import { statisticsRoutes } from './statistics/routes.js';
import { triageRoutes } from './triage/routes.js';
import { webRoutes } from './web.js';

// Without `mail`, the account emails fail with an error: index.ts passes the SMTP transport, the tests their own.
const noMail: Mail = async () => { throw new Error('mail is not configured'); };

/** appUrl: the address of the client, the base of the links in the account emails (APP_URL). clientDir: the built client to serve
    (Bucata 17); without it only the API and /health answer. */
export function buildServer({ db, now = () => new Date(), logger = false, mail = noMail, appUrl = 'http://localhost:5173', clientDir, trustProxy = false }:
  { db: pg.Pool; now?: () => Date; logger?: FastifyServerOptions['logger']; mail?: Mail; appUrl?: string; clientDir?: string; trustProxy?: string | false }) {
  // trustProxy: the address or range of the proxy in front (TRUST_PROXY, e.g. "10.0.0.0/8" or "uniquelocal"): `req.ip` is then the
  // address that proxy saw, so the IP limits (D-016, D-041) see the visitor. Never `true`, which would believe any X-Forwarded-For
  // the visitor sends; Fastify 5 treats a hop count as "trust nobody", so a number would silently do nothing.
  // A malformed escape in a served path (/issues/%E0) is no sesizare: with the client served it is rewritten to a path no view has, so it gets the 404 page, not Fastify's 400
  const app = Fastify({
    logger, trustProxy,
    ...(clientDir ? { rewriteUrl: (req: { url?: string }) => { try { decodeURI(req.url ?? ''); return req.url ?? ''; } catch { return '/bad-url'; } } } : {}),
  });
  // Only JSON bodies: a cross-site <form> can post text/plain without a CORS check (CSRF, Bucata 8)
  app.removeContentTypeParser('text/plain');
  // A POST without a body (the unmerge of DS-012) may still say application/json: an empty body is no body, not a 400. A route that
  // needs a body still refuses it through its schema.
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => {
    if (body === '') return done(null, undefined);
    try { done(null, JSON.parse(body as string)); } catch (err) { done(Object.assign(err as Error, { statusCode: 400 }), undefined); }
  });
  app.setErrorHandler<FastifyError>((err, req, reply) => {
    // A client error (validation, 4xx) keeps Fastify's own answer
    if (err.statusCode !== undefined && err.statusCode < 500) return reply.send(err);
    req.log.error({ err }, 'request failed');
    return reply.code(500).send({ statusCode: 500, error: 'Internal Server Error', message: 'A apărut o eroare pe server.' });
  });
  // Review hardening: no MIME sniffing, no framing, no full referrer to other sites
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('x-content-type-options', 'nosniff').header('x-frame-options', 'DENY').header('referrer-policy', 'strict-origin-when-cross-origin');
    return payload;
  });
  sesizariRoutes(app, { db, now });
  exportRoutes(app, { db, now });
  authRoutes(app, { db, now, mail, appUrl });
  reportRoutes(app, { db, now });
  engagementRoutes(app, { db, now });
  triageRoutes(app, { db, now });
  mergeRoutes(app, { db, now });
  statisticsRoutes(app, { db, now });
  adminRoutes(app, { db, now });
  notificationRoutes(app, { db });
  webRoutes(app, { db, clientDir });
  return app;
}
