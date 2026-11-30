// Reporting on DS-003 (Bucata 9): POST /api/sesizari writes, only for a signed-in, confirmed Cetățean (D-017, D-022, D-038);
// POST /api/uploads also for an Operator or Admin, for the resolution photo of DS-011 (D-042 (1), Bucata 11);
// GET /api/sesizari/duplicate is the read-only suggestion "Există deja, votează-o" (D-005, D-030).
// The rules: D-042. A refused request carries a `code` (ReportErrorCode), from which the client picks the text of its mock.
import { readFileSync } from 'node:fs';
import { addWorkingDays, bucharestDay, charLength, PHOTO_MAX_BYTES, STREET_MAX, streetIndex, TEXT_LIMITS, type NewReport, type ReportErrorCode,
  type SessionUser, type StreetCollection, type UploadResult } from '@proiect/shared';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { hourlyLimit } from '../accounts/limits.js';
import { fail as sendFail, limitKeys, writer } from '../accounts/guards.js';
import { inTransaction } from '../accounts/queries.js';
import { STREETS_FILE } from '../db/geo.js';
import { PhotoError, processPhoto } from '../photos/photo.js';
import { getSesizare } from '../sesizari/queries.js';
import * as q from './queries.js';

const MIN = 60_000;
const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
// D-014 (9): the street lines come from strazi.geojson, the only source; read once
const streets = streetIndex(JSON.parse(readFileSync(STREETS_FILE, 'utf8')) as StreetCollection);

const fail = (reply: FastifyReply, status: number, code: ReportErrorCode, message: string) => sendFail(reply, status, code, message);

const PHOTO_FAIL: Record<PhotoError['code'], [number, string]> = {
  too_large: [413, 'Poza are peste 10 MB.'],
  too_many_pixels: [400, 'Poza are prea mulți pixeli.'],
  unsupported_type: [400, 'Poza trebuie să fie JPEG, PNG sau HEIC.'],
  unreadable: [400, 'Nu am putut citi poza.'],
};

/** The trimmed text, if its length is within D-028; null for an optional text left empty; undefined when it is wrong.
 * A NUL character is wrong too: PostgreSQL cannot store it in text, and it would end in a 500 (review of PR #11). */
const text = (value: string | null | undefined, [min, max]: readonly [number, number]) => {
  const t = (value ?? '').trim();
  if (!t && min === 0) return null;
  const n = charLength(t); // characters, not UTF-16 units: an emoji is one, as PostgreSQL's char_length counts it (D-028)
  return n >= min && n <= max && !t.includes('\0') ? t : undefined;
};

export function reportRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  // D-042 (3): 20 uploads in 10 minutes; D-006: 5 sesizări in 10 minutes. Per account and per IP at once (D-031 (7)).
  const uploads = hourlyLimit(now, 20, 10 * MIN), reports = hourlyLimit(now, 5, 10 * MIN);
  const keys = limitKeys;

  /** A signed-in, confirmed Cetățean, or the reply already sent (D-017, D-022). */
  const citizen = (req: FastifyRequest, reply: FastifyReply) => writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să raportezi.',
    notConfirmed: 'Verifică-ți emailul ca să poți raporta.', notCitizen: 'Ca să raportezi, folosește contul tău de cetățean.' });

  // D-042 (1): a photo comes from a confirmed Cetățean (the report) or Operator or Admin (the resolution photo of DS-011)
  const uploader = (req: FastifyRequest, reply: FastifyReply) => writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să încarci o poză.',
    notConfirmed: 'Verifică-ți emailul ca să poți raporta.' });

  // D-038: the photo is the raw body, never a form type, which a cross-site <form> could send without a CORS check. The parser
  // and its 10 MB live in a plugin of their own with only this route, so every other route keeps Fastify's 1 MB (D-042 (1)).
  const uploaders = new WeakMap<FastifyRequest, SessionUser>();
  app.register(async upload => {
    upload.addContentTypeParser('application/octet-stream', { parseAs: 'buffer', bodyLimit: PHOTO_MAX_BYTES }, (_req, body, done) => done(null, body));
    upload.post('/api/uploads', {
      bodyLimit: PHOTO_MAX_BYTES,
      // Who and how often are checked before the body is read, so a refused request does not upload 10 MB first
      onRequest: async (req, reply) => {
        const user = await uploader(req, reply);
        if (!user) return reply;
        const k = keys(user, req);
        if (!k.every(key => uploads.allowed(key)))
          return fail(reply, 429, 'too_many_requests', 'Ai încărcat prea multe poze într-un timp scurt. Încearcă din nou peste câteva minute.');
        k.forEach(key => uploads.hit(key));
        uploaders.set(req, user);
      },
      errorHandler: (err: FastifyError, _req, reply) => {
        if (err.code === 'FST_ERR_CTP_BODY_TOO_LARGE') return fail(reply, 413, 'too_large', PHOTO_FAIL.too_large[1]);
        throw err; // the app's handler (D-039)
      },
    }, async (req, reply) => {
      if (!Buffer.isBuffer(req.body)) return fail(reply, 415, 'unsupported_type', PHOTO_FAIL.unsupported_type[1]);
      const user = uploaders.get(req)!;
      let photo;
      try {
        photo = await processPhoto(req.body);
      } catch (err) {
        if (!(err instanceof PhotoError)) throw err;
        const [status, message] = PHOTO_FAIL[err.code];
        return fail(reply, status, err.code, message);
      }
      await q.deleteOldUploads(db, now());
      const id = await q.saveUpload(db, user.id, photo, now());
      const result: UploadResult = { id, preview: `data:image/jpeg;base64,${photo.thumb.toString('base64')}`, gps: photo.gps };
      return reply.code(201).send(result);
    });
  });

  const LAT = { type: 'number', minimum: -90, maximum: 90 } as const, LON = { type: 'number', minimum: -180, maximum: 180 } as const;
  const TEXT = { type: 'string', maxLength: 5000 } as const; // the D-028 limits are checked after trimming
  app.post<{ Body: NewReport }>('/api/sesizari', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['uploadId', 'lat', 'lon', 'subcategoryId', 'title', 'description', 'street'],
      properties: { uploadId: ID, lat: LAT, lon: LON, subcategoryId: ID, title: TEXT, description: TEXT, street: { type: 'string', maxLength: STREET_MAX },
        reper: { anyOf: [TEXT, { type: 'null' }] }, anonymous: { type: 'boolean' }, website: { type: 'string', maxLength: 500 } } } },
  }, async (req, reply) => {
    const user = await citizen(req, reply);
    if (!user) return reply;
    const b = req.body;
    // D-006: a filled honeypot gets the generic error, and nothing is written
    if (b.website) return fail(reply, 400, 'generic', 'Nu am putut trimite sesizarea. Încearcă din nou.');
    // D-042 (8): the place is taken before the first await, so reports sent at once cannot all pass, and given back if refused
    const giveBack = reports.reserve(keys(user, req));
    if (!giveBack)
      return fail(reply, 429, 'too_many_requests', 'Poți trimite cel mult 5 sesizări în 10 minute. Încearcă din nou peste câteva minute.');
    let accepted = false;
    try {
      const title = text(b.title, TEXT_LIMITS.title), description = text(b.description, TEXT_LIMITS.description), reper = text(b.reper, TEXT_LIMITS.reper);
      if (!title || !description || reper === undefined) return fail(reply, 400, 'invalid_text', 'Un text e prea scurt sau prea lung.');
      const pin = { lat: b.lat, lon: b.lon };
      const ctx = await q.reportContext(db, b.subcategoryId, pin);
      if (!ctx) return fail(reply, 400, 'subcategory_invalid', 'Alege subcategoria.');
      if (!ctx.inside) return fail(reply, 400, 'outside_area', 'Locația selectată este în afara ariei Cartierului Tineretului.');
      if (!streets.names.includes(b.street)) return fail(reply, 400, 'street_invalid', 'Nu am găsit strada.');
      // D-042 (7): the street the pin gives under D-014 (6): the nearest one, or the one sent if it is at most 10 m away
      if (streets.forPin(pin, b.street, true).name !== b.street)
        return fail(reply, 400, 'street_not_at_pin', 'Strada nu e lângă pinul de pe hartă.');

      const at = now();
      const id = await inTransaction(db, async c => {
        if (!(await q.claimUpload(c, b.uploadId, user.id, at))) return null;
        return q.insertSesizare(c, { authorId: user.id, subcategoryId: b.subcategoryId, title, description, street: b.street, reper,
          lat: b.lat, lon: b.lon, anonymous: b.anonymous ?? false, photoId: b.uploadId, dueOn: addWorkingDays(bucharestDay(at), ctx.sla_days) }, at);
      });
      if (id === null) return fail(reply, 400, 'upload_invalid', 'Poza nu mai e disponibilă. Încarc-o din nou.');
      accepted = true;
      return reply.code(201).send(await getSesizare(db, id, at, user));
    } finally {
      if (!accepted) giveBack();
    }
  });

  app.get<{ Querystring: { lat: number; lon: number; categorie: number } }>('/api/sesizari/duplicate', {
    schema: { querystring: { type: 'object', additionalProperties: false, required: ['lat', 'lon', 'categorie'],
      properties: { lat: LAT, lon: LON, categorie: ID } } },
  }, async req => ({ items: await q.duplicates(db, req.query, req.query.categorie, now()) }));
}
