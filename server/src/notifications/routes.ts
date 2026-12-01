// The unsubscribe link of the notification email (D-019): the page it opens (DS-010, Bucata 14) needs no sign-in, and opening it
// changes nothing; the button posts here. The token is one per person, the same in every email, with no expiry; "Linkul nu e
// valid" only for a token that does not exist. It switches the notification emails only: the follows stay.
import type { FastifyInstance, FastifyReply } from 'fastify';
import type pg from 'pg';

const TOKEN = { type: 'string', minLength: 1, maxLength: 200 } as const;
const invalid = (reply: FastifyReply) =>
  reply.code(404).send({ statusCode: 404, error: 'Not Found', code: 'invalid_link', message: 'Linkul nu e valid.' });

export function notificationRoutes(app: FastifyInstance, { db }: { db: pg.Pool }) {
  app.get<{ Params: { token: string } }>('/api/unsubscribe/:token', {
    schema: { params: { type: 'object', required: ['token'], properties: { token: TOKEN } } },
  }, async (req, reply) => {
    const { rows: [u] } = await db.query<{ notify: boolean }>('SELECT notify FROM users WHERE unsubscribe_token = $1', [req.params.token]);
    return u ? { notify: u.notify } : invalid(reply);
  });

  app.post<{ Body: { token: string; notify: boolean } }>('/api/unsubscribe', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['token', 'notify'], properties: { token: TOKEN, notify: { type: 'boolean' } } } },
  }, async (req, reply) => {
    const { rows: [u] } = await db.query<{ notify: boolean }>(
      'UPDATE users SET notify = $2 WHERE unsubscribe_token = $1 RETURNING notify', [req.body.token, req.body.notify]);
    return u ? { notify: u.notify } : invalid(reply);
  });
}
