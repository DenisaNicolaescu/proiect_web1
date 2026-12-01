// /health, and the built client served by the server (Bucata 17): the files of `clientDir`, and the shell (index.html) at every view
// of the client with the real HTTP status. A path no view has, and a sesizare that does not exist, answer 404 with the same
// shell (Q-052, Q-054): the client then shows its own "Negăsită" or goes to the map, and a crawler sees a 404.
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { promisify } from 'node:util';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';

const brotli = promisify(brotliCompress), gz = promisify(gzip);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
/** Text that gains from compression; photos, fonts and other images are already compressed. */
const COMPRESSIBLE = /^(text\/|application\/json|image\/svg\+xml)/;
const MIN_COMPRESS = 1024;

/** The views of the client (client/src/App.tsx) except /issues/:id, which also needs the sesizare to exist. */
const VIEWS = [
  /^\/$/, /^\/report\/?$/, /^\/statistics\/?$/, /^\/operator\/triage\/?$/, /^\/unsubscribe\/?$/, /^\/me\/(profile|reports)\/?$/,
  /^\/auth\/(login|register|reset-password)\/?$/, /^\/admin\/(categories|users)\/?$/,
];
/** Private views: never in a search index, whatever the client shows (the 404 shell has its own noindex below). */
const PRIVATE = /^\/(auth|me|operator|admin)(\/|$)|^\/(report|unsubscribe)\/?$/;
const ISSUE = /^\/issues\/(\d{1,9})(\/(status|merge|unmerge))?\/?$/;

/** Where `GET /health` and the client are served. Without `clientDir` (the tests, `npm run dev:server`), only /health. */
export function webRoutes(app: FastifyInstance, { db, clientDir }: { db: pg.Pool; clientDir?: string }) {
  app.get('/health', async (_req, reply) => {
    try { await db.query('SELECT 1'); return { status: 'ok' }; }
    catch (err) { _req.log.error({ err }, 'health check failed'); return reply.code(503).send({ status: 'unavailable' }); }
  });

  // Compression of the text answers, brotli before gzip (`GET /api/sesizari`: 2.736 KB raw, 374 KB compressed, docs/masuratori.md)
  app.addHook('onSend', async (req, reply, payload) => {
    const type = String(reply.getHeader('content-type') ?? '');
    const accept = String(req.headers['accept-encoding'] ?? '');
    if (reply.getHeader('content-encoding') || !COMPRESSIBLE.test(type) || (!/\bbr\b/.test(accept) && !/\bgzip\b/.test(accept))) return payload;
    if (typeof payload !== 'string' && !Buffer.isBuffer(payload)) return payload;
    if (Buffer.byteLength(payload) < MIN_COMPRESS) return payload;
    reply.header('vary', 'Accept-Encoding');
    const br = /\bbr\b/.test(accept);
    reply.header('content-encoding', br ? 'br' : 'gzip');
    reply.removeHeader('content-length');
    return br ? brotli(payload, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : gz(payload);
  });

  if (!clientDir) return;
  const root = resolve(clientDir);
  let shell: Buffer | null = null;
  const getShell = async () => shell ??= await readFile(join(root, 'index.html'));

  app.setNotFoundHandler(async (req, reply) => {
    const { pathname } = new URL(req.url, 'http://x');
    if ((req.method !== 'GET' && req.method !== 'HEAD') || pathname.startsWith('/api/') || pathname === '/api')
      return reply.code(404).send({ statusCode: 404, error: 'Not Found', message: `Route ${req.method}:${pathname} not found` });
    let path: string;
    try { path = decodeURIComponent(pathname); } catch { path = ''; }

    // A file of the build: only inside `root`, never a directory or a path with a trailing part
    if (path && path !== '/' && !path.includes('\0')) {
      const file = resolve(root, '.' + path);
      const type = TYPES[extname(file)];
      if (type && file.startsWith(root + sep) && !path.endsWith('/') && file !== join(root, 'index.html')) {
        try {
          const body = await readFile(file);
          // The build names its files by their content: they never change
          const cache = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
          return reply.header('cache-control', cache).type(type).send(body);
        } catch { /* not a file: a 404 below */ }
      }
    }

    // A missing file (/assets/old.js, /robots.txt) is a plain 404: the shell would be an HTML answer where a script was asked for
    if (extname(pathname)) return reply.code(404).type('text/plain; charset=utf-8').send('Not Found');
    let found = path !== '' && VIEWS.some(v => v.test(pathname));
    const issue = ISSUE.exec(pathname);
    if (issue) {
      const { rows } = await db.query('SELECT 1 FROM sesizari WHERE id = $1', [Number(issue[1])]);
      found = rows.length > 0;
    }
    reply.header('cache-control', 'no-cache').type(TYPES['.html']!);
    if (!found || PRIVATE.test(pathname)) reply.header('x-robots-tag', 'noindex');
    if (!found) reply.code(404);
    return reply.send(await getShell());
  });
}
