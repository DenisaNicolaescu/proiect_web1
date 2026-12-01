// The merge and unmerge of DS-012 (Bucata 12, D-005, D-030, D-015): the possible duplicates of a sesizare, the preview of a merge
// and of an unmerge, and the two steps, only for a signed-in, confirmed Operator or Admin (D-022, D-038). A refused request carries
// a `code` (MergeErrorCode); a sesizare that was merged meanwhile gets 409 already_merged with where it went (the mock's conflict).
import type { MergeErrorCode, MergeRequest } from '@proiect/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { fail as sendFail, writer } from '../accounts/guards.js';
import { inTransaction } from '../accounts/queries.js';
import { getSesizare } from '../sesizari/queries.js';
import * as q from './queries.js';

const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
const PARAMS = { params: { type: 'object', properties: { id: ID }, required: ['id'] } } as const;
const fail = (reply: FastifyReply, status: number, code: MergeErrorCode, message: string) => sendFail(reply, status, code, message);

export function mergeRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  const staff = async (req: FastifyRequest, reply: FastifyReply) => {
    // The answers depend on the session: no shared cache may keep them
    reply.header('cache-control', 'private, no-store');
    return writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să unești sesizări.', notConfirmed: 'Verifică-ți emailul.',
      notStaff: 'Doar operatorii și adminii unesc sesizările.' });
  };
  const exists = async (id: number) => (await db.query('SELECT 1 FROM sesizari WHERE id = $1', [id])).rowCount! > 0;

  app.get<{ Params: { id: number } }>('/api/sesizari/:id/duplicates', { schema: PARAMS }, async (req, reply) => {
    if (!(await staff(req, reply))) return reply;
    if (!(await exists(req.params.id))) return reply.callNotFound();
    return { items: await q.candidates(db, req.params.id, now()) };
  });

  app.get<{ Params: { id: number }; Querystring: { cu: number } }>('/api/sesizari/:id/merge-preview', {
    schema: { ...PARAMS, querystring: { type: 'object', additionalProperties: false, required: ['cu'], properties: { cu: ID } } },
  }, async (req, reply) => {
    if (!(await staff(req, reply))) return reply;
    const { id } = req.params, { cu } = req.query;
    if (!(await exists(id))) return reply.callNotFound();
    const { rows: [m] } = await db.query<{ merged_into_id: number | null }>('SELECT merged_into_id FROM sesizari WHERE id = $1 OR id = $2 ORDER BY merged_into_id LIMIT 1', [id, cu]);
    if (m && m.merged_into_id !== null) return reply.code(409).send({ statusCode: 409, error: 'Conflict', code: 'already_merged' satisfies MergeErrorCode,
      message: 'Una dintre sesizări e deja unită cu alta.', mergedInto: m.merged_into_id });
    const distance = await q.pairDistance(db, id, cu, now());
    if (distance === null) return fail(reply, 400, 'not_duplicates', 'Sesizările nu sunt posibile duplicate: aceeași categorie, sub 50 m, deschise, din ultimele 30 de zile.');
    const preview = await q.mergePreview(db, id, cu, distance, now());
    return preview ?? reply.callNotFound();
  });

  app.get<{ Params: { id: number } }>('/api/sesizari/:id/unmerge-preview', { schema: PARAMS }, async (req, reply) => {
    if (!(await staff(req, reply))) return reply;
    const p = await q.unmergePreview(db, req.params.id, now());
    if (p === 'missing') return reply.callNotFound();
    if (p === 'not_merged') return fail(reply, 409, 'not_merged', 'Sesizarea nu mai e unită cu alta.');
    return p;
  });

  app.post<{ Params: { id: number }; Body: MergeRequest }>('/api/sesizari/:id/merge', {
    schema: { ...PARAMS, body: { type: 'object', additionalProperties: false, required: ['into'], properties: { into: ID } } },
  }, async (req, reply) => {
    const user = await staff(req, reply);
    if (!user) return reply;
    const { id } = req.params, at = now();
    const outcome = await inTransaction(db, c => q.merge(c, id, req.body.into, user.id, at));
    if (outcome === 'missing') return reply.callNotFound();
    if (outcome === 'not_duplicates') return fail(reply, 400, 'not_duplicates',
      'Sesizările nu sunt posibile duplicate: aceeași categorie, sub 50 m, deschise, din ultimele 30 de zile.');
    if (outcome === 'has_merges') return fail(reply, 409, 'has_merges', 'Alte sesizări sunt unite cu aceasta: desfă întâi unirile, ca să nu se formeze lanțuri.');
    if (typeof outcome === 'object') return reply.code(409).send({ statusCode: 409, error: 'Conflict', code: 'already_merged' satisfies MergeErrorCode,
      message: `Sesizarea #${id} a fost deja unită cu alta.`, mergedInto: outcome.already });
    return getSesizare(db, req.body.into, at, user);
  });

  app.post<{ Params: { id: number } }>('/api/sesizari/:id/unmerge', { schema: PARAMS }, async (req, reply) => {
    const user = await staff(req, reply);
    if (!user) return reply;
    const { id } = req.params, at = now();
    const outcome = await inTransaction(db, c => q.unmerge(c, id, user.id, at));
    if (outcome === 'missing') return reply.callNotFound();
    if (outcome === 'not_merged') return fail(reply, 409, 'not_merged', 'Sesizarea nu mai e unită cu alta.');
    return getSesizare(db, id, at, user);
  });
}
