// The triage (Bucata 11): the queue of DS-004 (GET /api/triage, Q-025, Q-074) and a status change of DS-011
// (POST /api/sesizari/:id/status, D-015), only for a signed-in, confirmed Operator or Admin (D-017, D-022, D-038), and the
// resolution photo of a step, served through its sesizare (D-038). A refused request carries a `code` (TriageErrorCode).
import { readFileSync } from 'node:fs';
import { addWorkingDays, bucharestDay, charLength, FILTER_STATUSES, isReopening, needsReason, NEXT_STATUS, STATUSES, streetIndex,
  TEXT_LIMITS, type StatusChangeRequest, type StreetCollection, type TriageErrorCode } from '@proiect/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { fail as sendFail, writer } from '../accounts/guards.js';
import { inTransaction } from '../accounts/queries.js';
import { STREETS_FILE } from '../db/geo.js';
import { claimUpload } from '../reports/queries.js';
import { getSesizare } from '../sesizari/queries.js';
import { getChangePhoto, lockSesizare, saveChange, triageQueue, type QueueFilters } from './queries.js';

const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
const PHOTO_CACHE = 'public, max-age=86400'; // D-038, as the photo of the report
// D-014 (9): the 16 street names come from strazi.geojson, the only source; read once
const STREET_NAMES = streetIndex(JSON.parse(readFileSync(STREETS_FILE, 'utf8')) as StreetCollection).names;

const fail = (reply: FastifyReply, status: number, code: TriageErrorCode, message: string) => sendFail(reply, status, code, message);

export function triageRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  const staff = (req: FastifyRequest, reply: FastifyReply) => writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să triezi sesizările.',
    notConfirmed: 'Verifică-ți emailul.', notStaff: 'Doar operatorii și adminii triază sesizările.' });

  app.get<{ Querystring: QueueFilters }>('/api/triage', {
    schema: { querystring: { type: 'object', additionalProperties: false, properties: {
      status: { type: 'array', items: { type: 'string', enum: [...FILTER_STATUSES] }, maxItems: FILTER_STATUSES.length },
      categorie: ID,
      strada: { type: 'string', enum: STREET_NAMES },
    } } },
  }, async (req, reply) => {
    // The answer depends on the session: no shared cache may keep it
    reply.header('cache-control', 'private, no-store');
    if (!(await staff(req, reply))) return reply;
    return triageQueue(db, req.query, now());
  });

  app.post<{ Params: { id: number }; Body: StatusChangeRequest }>('/api/sesizari/:id/status', {
    schema: { params: { type: 'object', properties: { id: ID }, required: ['id'] },
      body: { type: 'object', additionalProperties: false, required: ['from', 'to'], properties: {
        from: { type: 'string', enum: [...STATUSES] }, to: { type: 'string', enum: [...STATUSES] },
        reason: { anyOf: [{ type: 'string', maxLength: 5000 }, { type: 'null' }] }, // D-028 is checked after trimming
        uploadId: { anyOf: [ID, { type: 'null' }] },
      } } },
  }, async (req, reply) => {
    const user = await staff(req, reply);
    if (!user) return reply;
    const { id } = req.params, { from, to } = req.body;
    if (!NEXT_STATUS[from].includes(to)) return fail(reply, 400, 'step_invalid', 'Pasul nu e permis de la acest status.');
    let reason: string | null = null; // kept only for a step that needs it (D-015)
    if (needsReason(from, to)) {
      reason = (req.body.reason ?? '').trim();
      const [min, max] = TEXT_LIMITS.reason, n = charLength(reason); // characters, not UTF-16 units (D-028)
      // A NUL cannot be stored in text: refused here, not a 500 (as the comments, review of PR #11)
      if (n < min || n > max || reason.includes('\0'))
        return fail(reply, 400, 'invalid_reason', 'Motivul trebuie să aibă între 5 și 500 de caractere.');
    }
    const uploadId = to === 'rezolvata' ? req.body.uploadId ?? null : null;
    if (to === 'rezolvata' && uploadId === null) return fail(reply, 400, 'photo_required', 'Adaugă poza de la rezolvare.');

    const at = now();
    // The row stays locked until the change is saved: a second change from the same status waits, then sees it is stale (Q-072)
    const outcome = await inTransaction(db, async c => {
      const s = await lockSesizare(c, id);
      if (!s) return 'missing';
      if (s.status !== from) return { stale: s.status };
      if (uploadId !== null && !(await claimUpload(c, uploadId, user.id, at))) return 'upload';
      // D-015, D-021 (2), D-024: at a reopening the termen starts again from today, with the SLA in force today
      const dueOn = isReopening(from) ? addWorkingDays(bucharestDay(at), s.sla_days) : null;
      await saveChange(c, { sesizareId: id, from, to, reason, photoId: uploadId, by: user.id, dueOn }, at);
      return 'saved';
    });
    if (outcome === 'missing') return reply.callNotFound();
    // The status it has now goes with the refusal, so DS-011 shows it without a second request (Q-072, Bucata 11b)
    if (typeof outcome === 'object')
      return reply.code(409).send({ statusCode: 409, error: 'Conflict', code: 'stale_status' satisfies TriageErrorCode,
        message: 'Statusul sesizării s-a schimbat între timp.', status: outcome.stale });
    if (outcome === 'upload') return fail(reply, 400, 'upload_invalid', 'Poza nu mai e disponibilă. Încarc-o din nou.');
    return getSesizare(db, id, at, user);
  });

  app.get<{ Params: { id: number; changeId: number; size: 'thumb' | 'large' } }>('/api/sesizari/:id/status/:changeId/photo/:size', {
    schema: { params: { type: 'object', properties: { id: ID, changeId: ID, size: { type: 'string', enum: ['thumb', 'large'] } },
      required: ['id', 'changeId', 'size'] } },
  }, async (req, reply) => {
    const jpeg = await getChangePhoto(db, req.params.id, req.params.changeId, req.params.size);
    if (!jpeg) return reply.callNotFound();
    return reply.type('image/jpeg').header('cache-control', PHOTO_CACHE).send(jpeg);
  });
}
