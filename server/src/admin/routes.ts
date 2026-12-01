// The Admin API (Bucata 15): /api/admin/categories and /subcategories for DS-006 (D-021), /users and /users/:id/role for DS-013 (D-021 (4),
// D-022). Only a signed-in, confirmed Admin; a refused request carries a `code` (AdminErrorCode) and, for a name already used, the name it clashes with.
import { slaError, type AdminErrorCode, type Role } from '@proiect/shared';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { fail as sendFail, writer } from '../accounts/guards.js';
import { inTransaction } from '../accounts/queries.js';
import * as q from './queries.js';

const ID = { type: 'integer', minimum: 1, maximum: 2147483647 } as const;
// The names and the SLA are checked after trimming (D-021, Q-079); the schema only keeps a huge string from reaching them
const NAME = { type: 'string', maxLength: 1000 } as const;
const params = { type: 'object', properties: { id: ID }, required: ['id'] } as const;
const body = (properties: Record<string, object>, required: string[] = []) =>
  ({ type: 'object', additionalProperties: false, required, minProperties: 1, properties });

const fail = (reply: FastifyReply, status: number, code: AdminErrorCode, message: string) => sendFail(reply, status, code, message);

export function adminRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  const admin = (req: FastifyRequest, reply: FastifyReply) => writer(db, req, reply, now(), { notSignedIn: 'Intră în cont ca să administrezi aplicația.',
    notConfirmed: 'Verifică-ți emailul.', notAdmin: 'Doar adminii administrează categoriile și conturile.' });
  const refuse = (reply: FastifyReply, r: q.Refusal) => {
    switch (r.refused) {
      case 'missing': return reply.callNotFound();
      case 'invalid_name': return reply.code(400).send({ statusCode: 400, error: 'Bad Request', code: 'invalid_name' satisfies AdminErrorCode, message: r.message });
      case 'name_taken': return reply.code(409).send({ statusCode: 409, error: 'Conflict', code: 'name_taken' satisfies AdminErrorCode, message: r.message, existing: r.existing });
      case 'has_sesizari': return fail(reply, 409, 'has_sesizari', 'Are sesizări, așa că nu se poate șterge.');
      case 'only_subcategory': return fail(reply, 409, 'only_subcategory', 'E singura subcategorie a categoriei: fiecare sesizare are una.');
      case 'own_role': return fail(reply, 403, 'own_role', 'Nu îți poți schimba propriul rol.');
      case 'account_unconfirmed': return fail(reply, 409, 'account_unconfirmed', 'Contul trebuie să-și confirme întâi emailul.');
      case 'last_admin': return fail(reply, 409, 'last_admin', 'Contul e singurul admin: aplicația are nevoie de cel puțin unul.');
    }
  };
  // Every answer depends on the session: no shared cache may keep it
  const priv = (reply: FastifyReply) => reply.header('cache-control', 'private, no-store');
  const sla = (reply: FastifyReply, v: unknown) => {
    const message = slaError(v);
    return message ? fail(reply, 400, 'invalid_sla', message) : null;
  };

  app.get('/api/admin/categories', async (req, reply) => {
    priv(reply);
    if (!(await admin(req, reply))) return reply;
    return q.listAdminCategories(db);
  });

  app.post<{ Body: { name: string; slaDays: unknown; subcategory: string } }>('/api/admin/categories', {
    schema: { body: body({ name: NAME, slaDays: {}, subcategory: NAME }, ['name', 'slaDays', 'subcategory']) },
  }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    const bad = sla(reply, req.body.slaDays);
    if (bad) return bad;
    const out = await inTransaction(db, c => q.addCategory(c, { name: req.body.name, slaDays: Number(req.body.slaDays), subcategory: req.body.subcategory }));
    return 'refused' in out ? refuse(reply, out) : reply.code(201).send(out);
  });

  app.patch<{ Params: { id: number }; Body: { slaDays?: unknown; name?: string; hidden?: boolean } }>('/api/admin/categories/:id', {
    schema: { params, body: body({ slaDays: {}, name: NAME, hidden: { type: 'boolean' } }) },
  }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    if ('slaDays' in req.body) { const bad = sla(reply, req.body.slaDays); if (bad) return bad; }
    const v = { ...req.body, slaDays: 'slaDays' in req.body ? Number(req.body.slaDays) : undefined };
    const out = await inTransaction(db, c => q.changeCategory(c, req.params.id, v));
    return 'refused' in out ? refuse(reply, out) : out;
  });

  app.delete<{ Params: { id: number } }>('/api/admin/categories/:id', { schema: { params } }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    const out = await inTransaction(db, c => q.deleteCategory(c, req.params.id));
    return out === true ? reply.code(204).send() : refuse(reply, out);
  });

  app.post<{ Params: { id: number }; Body: { name: string } }>('/api/admin/categories/:id/subcategories', {
    schema: { params, body: body({ name: NAME }, ['name']) },
  }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    const out = await inTransaction(db, c => q.addSubcategory(c, req.params.id, req.body.name));
    return 'refused' in out ? refuse(reply, out) : reply.code(201).send(out);
  });

  app.patch<{ Params: { id: number }; Body: { name?: string; hidden?: boolean } }>('/api/admin/subcategories/:id', {
    schema: { params, body: body({ name: NAME, hidden: { type: 'boolean' } }) },
  }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    const out = await inTransaction(db, c => q.changeSubcategory(c, req.params.id, req.body));
    return 'refused' in out ? refuse(reply, out) : out;
  });

  app.delete<{ Params: { id: number } }>('/api/admin/subcategories/:id', { schema: { params } }, async (req, reply) => {
    if (!(await admin(req, reply))) return reply;
    const out = await inTransaction(db, c => q.deleteSubcategory(c, req.params.id));
    return out === true ? reply.code(204).send() : refuse(reply, out);
  });

  app.get('/api/admin/users', async (req, reply) => {
    priv(reply);
    const user = await admin(req, reply);
    if (!user) return reply;
    return q.listUsers(db, user.id);
  });

  app.put<{ Params: { id: number }; Body: { role: Role } }>('/api/admin/users/:id/role', {
    schema: { params, body: { type: 'object', additionalProperties: false, required: ['role'],
      properties: { role: { type: 'string', enum: ['cetatean', 'operator', 'admin'] } } } },
  }, async (req, reply) => {
    const user = await admin(req, reply);
    if (!user) return reply;
    const out = await inTransaction(db, c => q.setRole(c, user.id, req.params.id, req.body.role));
    return 'refused' in out ? refuse(reply, out) : out;
  });
}
