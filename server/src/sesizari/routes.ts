// The read-only public API of DS-001 and DS-002 (D-038); the detail adds what the signed-in account has done (Bucata 10).
// Fastify validates every input with its schema: ids are whole numbers from 1, the filters are fixed values only (no free
// date, review of PR #2), anything else is a 400.
import { AGE_FILTERS, FILTER_STATUSES } from '@proiect/shared';
import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { writer } from '../accounts/guards.js';
import { currentUser } from '../accounts/routes.js';
import { getPhoto, getSesizare, listCategories, listSesizari, listSubcategories, mySesizari, type ListFilters } from './queries.js';

const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
// D-038: one day, not immutable, so a photo that must be taken down leaves the caches within a day
const PHOTO_CACHE = 'public, max-age=86400';

export function sesizariRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  app.get<{ Querystring: ListFilters }>('/api/sesizari', {
    schema: { querystring: { type: 'object', additionalProperties: false, properties: {
      categorie: ID,
      status: { type: 'array', items: { type: 'string', enum: [...FILTER_STATUSES] }, maxItems: FILTER_STATUSES.length },
      raportata: { type: 'string', enum: AGE_FILTERS.map(a => a.value) },
    } } },
  }, req => listSesizari(db, req.query, now()));

  // DS-009 (Bucata 14): only a signed-in, confirmed Cetățean has lists (D-017, D-022); the answer depends on the session, so no shared cache keeps it
  app.get('/api/me/sesizari', async (req, reply) => {
    reply.header('cache-control', 'private, no-store');
    const at = now();
    const user = await writer(db, req, reply, at, { notSignedIn: 'Intră în cont ca să-ți vezi sesizările.',
      notConfirmed: 'Verifică-ți emailul ca să poți raporta.', notCitizen: 'Ca să-ți vezi sesizările, folosește contul tău de cetățean.' });
    if (!user) return reply;
    return mySesizari(db, user.id, at);
  });

  app.get<{ Params: { id: number } }>('/api/sesizari/:id', {
    schema: { params: { type: 'object', properties: { id: ID }, required: ['id'] } },
  }, async (req, reply) => {
    // The viewer's vote and follow depend on the session (Bucata 10): no shared cache may keep the answer (review of PR #11)
    reply.header('cache-control', 'private, no-store');
    const at = now(), user = await currentUser(db, req, at);
    return (await getSesizare(db, req.params.id, at, user)) ?? reply.callNotFound();
  });

  app.get<{ Params: { id: number; size: 'thumb' | 'large' } }>('/api/sesizari/:id/photo/:size', {
    schema: { params: { type: 'object', properties: { id: ID, size: { type: 'string', enum: ['thumb', 'large'] } }, required: ['id', 'size'] } },
  }, async (req, reply) => {
    const jpeg = await getPhoto(db, req.params.id, req.params.size);
    if (!jpeg) return reply.callNotFound();
    // The ETag is the hash of the bytes: after the day a cache asks again and gets a 304 unless the photo changed
    const etag = `"${createHash('sha1').update(jpeg).digest('base64url')}"`;
    reply.header('cache-control', PHOTO_CACHE).header('etag', etag);
    if (req.headers['if-none-match'] === etag) return reply.code(304).send();
    return reply.type('image/jpeg').send(jpeg);
  });

  // ?raportare=1: what the report form offers (DS-003), without the categories and subcategories an Admin hid (D-021 (3), Bucata 15)
  const forReport = { schema: { querystring: { type: 'object', additionalProperties: false, properties: { raportare: { type: 'string', enum: ['1'] } } } } };
  app.get<{ Querystring: { raportare?: string } }>('/api/categories', forReport, (req, reply) => { reply.header('cache-control', 'public, max-age=300'); return listCategories(db, req.query.raportare === '1'); });
  app.get<{ Querystring: { raportare?: string } }>('/api/subcategories', forReport, req => listSubcategories(db, req.query.raportare === '1'));
}
