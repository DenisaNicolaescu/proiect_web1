// The Fastify app, without listening, so tests use inject() with the test database and a fixed clock.
import Fastify from 'fastify';
import type pg from 'pg';
import { sesizariRoutes } from './sesizari/routes.js';

export function buildServer({ db, now = () => new Date() }: { db: pg.Pool; now?: () => Date }) {
  const app = Fastify({ logger: false });
  sesizariRoutes(app, { db, now });
  return app;
}
