// The public statistics of DS-005 (D-016, D-038): read-only, no input, the same for everyone.
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { getStatistics } from './queries.js';

export function statisticsRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  app.get('/api/statistics', () => getStatistics(db, now()));
}
