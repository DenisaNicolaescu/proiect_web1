// The Fastify app, without listening, so tests use inject() with the test database and a fixed clock.
// A server error (5xx) reaches the visitor only as a generic 500; the real error goes to the log (D-039).
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import type pg from 'pg';
import { exportRoutes } from './export/routes.js';
import { sesizariRoutes } from './sesizari/routes.js';

export function buildServer({ db, now = () => new Date(), logger = false }:
  { db: pg.Pool; now?: () => Date; logger?: FastifyServerOptions['logger'] }) {
  const app = Fastify({ logger });
  app.setErrorHandler<FastifyError>((err, req, reply) => {
    // A client error (validation, 4xx) keeps Fastify's own answer
    if (err.statusCode !== undefined && err.statusCode < 500) return reply.send(err);
    req.log.error({ err }, 'request failed');
    return reply.code(500).send({ statusCode: 500, error: 'Internal Server Error', message: 'A apărut o eroare pe server.' });
  });
  sesizariRoutes(app, { db, now });
  exportRoutes(app, { db, now });
  return app;
}
