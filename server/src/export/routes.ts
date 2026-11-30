// The export of DS-001 (D-025, D-040): every sesizare as CSV or GeoJSON, whatever the filters, so the endpoints take no input.
import { bucharestDay } from '@proiect/shared';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { toCsv, toGeoJson } from './format.js';
import { exportRows } from './queries.js';

export function exportRoutes(app: FastifyInstance, { db, now }: { db: pg.Pool; now: () => Date }) {
  // D-040 (1): sesizari-<today's Bucharest day>.<ext>
  const attachment = (ext: string) => `attachment; filename="sesizari-${bucharestDay(now())}.${ext}"`;

  app.get('/api/export.csv', async (_req, reply) =>
    reply.type('text/csv; charset=utf-8').header('content-disposition', attachment('csv')).send(toCsv(await exportRows(db))));

  app.get('/api/export.geojson', async (_req, reply) =>
    reply.type('application/geo+json; charset=utf-8').header('content-disposition', attachment('geojson'))
      .send(JSON.stringify(toGeoJson(await exportRows(db)))));
}
