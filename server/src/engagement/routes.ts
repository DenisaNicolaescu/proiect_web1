// The vote, follow and comments of DS-002 (Bucata 10). They write (D-038): the vote and the follow only for a signed-in,
// confirmed Cetățean, the comments also for an Operator or Admin (D-017, D-022). PUT and DELETE have no body, and a
// cross-site <form> cannot send them; a comment is JSON. A fuzionată sesizare takes none of them (Q-017); the author has
// no vote of their own to cast or withdraw (Q-016). Limits per account and per IP at once (D-006, D-031 (7)).
import { TEXT_LIMITS, charLength, type EngagementErrorCode, type FollowResult, type VoteResult } from '@proiect/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { fail as sendFail, limitKeys, writer } from '../accounts/guards.js';
import { hourlyLimit } from '../accounts/limits.js';
import * as q from './queries.js';

const MIN = 60_000;
const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
const PARAMS = { params: { type: 'object', properties: { id: ID }, required: ['id'] } } as const;
const fail = (reply: FastifyReply, status: number, code: EngagementErrorCode, message: string) => sendFail(reply, status, code, message);

type Req = FastifyRequest<{ Params: { id: number } }>;

export function engagementRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  // D-006: 30 votes and 10 comments in 10 minutes; a withdrawal counts as a vote (Q-016), a change that does nothing does not (Q-066)
  const votes = hourlyLimit(now, 30, 10 * MIN), comments = hourlyLimit(now, 10, 10 * MIN);

  /** The sesizare, if it exists and is not fuzionată; otherwise the reply already sent. */
  const mergedMessage = 'Sesizarea a fost unită cu alta: votează, comentează și urmărește acolo.';
  const open = async (id: number, reply: FastifyReply) => {
    const s = await q.sesizareState(db, id);
    if (!s) { await reply.callNotFound(); return null; }
    if (s.status === 'fuzionata') { await fail(reply, 409, 'merged', mergedMessage); return null; }
    return s;
  };

  const vote = (on: boolean) => async (req: Req, reply: FastifyReply) => {
    const user = await writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să votezi și să comentezi.',
      notConfirmed: 'Verifică-ți emailul ca să poți vota.', notCitizen: 'Operatorii și adminii nu votează.' });
    if (!user) return reply;
    const id = req.params.id;
    const s = await open(id, reply);
    if (!s) return reply;
    if (s.authorId === user.id) return fail(reply, 403, 'own_sesizare', 'Ai raportat-o tu, așa că votul tău e deja inclus în număr.');
    const answer = async (): Promise<VoteResult> => ({ votes: await q.voteCount(db, id), voted: on });
    if ((await q.hasRow(db, 'votes', id, user.id)) === on) return answer(); // nothing to change, nothing counted (Q-066)
    const giveBack = votes.reserve(limitKeys(user, req));
    if (!giveBack) return fail(reply, 429, 'too_many_requests', 'Ai votat sau ți-ai retras votul de prea multe ori în ultimele minute. Încearcă din nou peste câteva minute.');
    // A request sent at the same moment may have made the change first: then this one changed nothing and gives its place back
    // The write checks the status again under the lock of the sesizare: a merge may have come in between (Q-067)
    const w = await q.ifOpen(db, id, c => q.setRow(c, 'votes', id, user.id, on, now()));
    if (!w || w.merged) { giveBack(); if (!w) return reply.callNotFound(); return fail(reply, 409, 'merged', mergedMessage); }
    if (!w.value) giveBack();
    return answer();
  };
  app.put<{ Params: { id: number } }>('/api/sesizari/:id/vote', { schema: PARAMS }, vote(true));
  app.delete<{ Params: { id: number } }>('/api/sesizari/:id/vote', { schema: PARAMS }, vote(false));

  // The follow has no limit (D-006 names none); it only keeps a row, the emails come from the job of D-032
  const follow = (on: boolean) => async (req: Req, reply: FastifyReply) => {
    const user = await writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să urmărești sesizarea.',
      notConfirmed: 'Verifică-ți emailul ca să poți urmări sesizări.', notCitizen: 'Operatorii și adminii urmăresc sesizările din coada de triaj.' });
    if (!user) return reply;
    if (!(await open(req.params.id, reply))) return reply;
    const w = await q.ifOpen(db, req.params.id, c => q.setRow(c, 'follows', req.params.id, user.id, on, now()));
    if (!w) return reply.callNotFound();
    if (w.merged) return fail(reply, 409, 'merged', mergedMessage);
    const result: FollowResult = { following: on };
    return result;
  };
  app.put<{ Params: { id: number } }>('/api/sesizari/:id/follow', { schema: PARAMS }, follow(true));
  app.delete<{ Params: { id: number } }>('/api/sesizari/:id/follow', { schema: PARAMS }, follow(false));

  app.post<{ Params: { id: number }; Body: { text: string; website?: string } }>('/api/sesizari/:id/comments', {
    schema: { ...PARAMS, body: { type: 'object', additionalProperties: false, required: ['text'],
      properties: { text: { type: 'string', maxLength: 5000 }, website: { type: 'string', maxLength: 500 } } } },
  }, async (req, reply) => {
    const user = await writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să votezi și să comentezi.',
      notConfirmed: 'Confirmă-ți emailul ca să poți comenta.' });
    if (!user) return reply;
    // D-006: a filled honeypot gets the generic error, and nothing is written (Q-066)
    if (req.body.website) return fail(reply, 400, 'generic', 'Nu am putut publica comentariul. Încearcă din nou.');
    // Only comments accepted count: the place is taken before the next await and given back if refused (as D-042 (8))
    const giveBack = comments.reserve(limitKeys(user, req));
    if (!giveBack) return fail(reply, 429, 'too_many_requests', 'Poți trimite cel mult 10 comentarii în 10 minute. Încearcă din nou peste câteva minute.');
    let accepted = false;
    try {
      const text = req.body.text.trim();
      const [min, max] = TEXT_LIMITS.comment;
      const n = charLength(text); // characters, not UTF-16 units (D-028)
      if (n < min || n > max)
        return fail(reply, 400, 'invalid_text', text ? 'Comentariul are peste 1.000 de caractere.' : 'Scrie comentariul înainte să-l trimiți.');
      // PostgreSQL cannot store a NUL character in text: refused here, not a 500 from the insert (review of PR #11)
      if (text.includes('\0')) return fail(reply, 400, 'invalid_text', 'Comentariul conține un caracter nepermis.');
      if (!(await open(req.params.id, reply))) return reply;
      const w = await q.ifOpen(db, req.params.id, c => q.insertComment(c, { sesizareId: req.params.id, userId: user.id, byOperator: user.role !== 'cetatean', text }, now()));
      if (!w) { await reply.callNotFound(); return reply; }
      if (w.merged) return fail(reply, 409, 'merged', mergedMessage);
      accepted = true;
      return reply.code(201).send(w.value);
    } finally {
      if (!accepted) giveBack();
    }
  });
}
