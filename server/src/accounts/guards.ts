// Who may write: the checks shared by reporting (Bucata 9), the vote, follow and comments of DS-002 (Bucata 10) and the triage (Bucata 11).
// A refused request carries a `code`, from which the client picks the text of its mock (PATTERN-015).
import type { SessionUser } from '@proiect/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { currentUser } from './routes.js';

const STATUS_TEXT: Record<number, string> = { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 409: 'Conflict',
  413: 'Payload Too Large', 415: 'Unsupported Media Type', 429: 'Too Many Requests' };

export const fail = (reply: FastifyReply, status: number, code: string, message: string) =>
  reply.code(status).send({ statusCode: status, error: STATUS_TEXT[status], code, message });

/** The messages of a refusal; without notCitizen, an Operator or Admin may go on (comments, D-022); with notStaff, only an
    Operator or Admin may (the triage, Bucata 11), with notAdmin only an Admin (Bucata 15). */
export type Refusals = { notSignedIn: string; notConfirmed: string; notCitizen?: string; notStaff?: string; notAdmin?: string };

/** The signed-in, confirmed account (a Cetățean when `notCitizen` is given, an Operator or Admin when `notStaff` is), or null
    with the reply already sent (D-017, D-022). */
export async function writer(db: pg.Pool, req: FastifyRequest, reply: FastifyReply, now: Date, r: Refusals): Promise<SessionUser | null> {
  const user = await currentUser(db, req, now);
  if (!user) { await fail(reply, 401, 'not_signed_in', r.notSignedIn); return null; }
  if (!user.confirmed) { await fail(reply, 403, 'not_confirmed', r.notConfirmed); return null; }
  if (r.notCitizen && user.role !== 'cetatean') { await fail(reply, 403, 'not_citizen', r.notCitizen); return null; }
  if (r.notStaff && user.role === 'cetatean') { await fail(reply, 403, 'not_staff', r.notStaff); return null; }
  if (r.notAdmin && user.role !== 'admin') { await fail(reply, 403, 'not_admin', r.notAdmin); return null; }
  return user;
}

/** The keys of a limit: per account and per IP at once (D-031 (7)). */
export const limitKeys = (user: SessionUser, req: FastifyRequest) => [`user:${user.id}`, `ip:${req.ip}`];
