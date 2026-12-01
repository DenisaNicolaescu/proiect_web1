// The SQL of the public statistics (D-016): one light row per sesizare but the fuzionate, never a photo or a text. The last
// resolution is the latest step to rezolvată, and only while the sesizare is rezolvată (a reopened one is open again, D-015).
import { bucharestDay, statistics, type Statistics, type Status } from '@proiect/shared';
import type pg from 'pg';
import { listCategories } from '../sesizari/queries.js';

export async function getStatistics(db: pg.Pool, now: Date): Promise<Statistics> {
  const { rows } = await db.query<{ category: string; status: Status; reported_at: Date; due_on: string; resolved_at: Date | null }>(
    `SELECT c.name AS category, s.status, s.reported_at, s.due_on::text AS due_on,
       CASE WHEN s.status = 'rezolvata' THEN (SELECT max(h.changed_at) FROM status_changes h WHERE h.sesizare_id = s.id AND h.to_status = 'rezolvata') END AS resolved_at
     FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id
     WHERE s.status <> 'fuzionata'`);
  return statistics(rows.map(r => ({ category: r.category, status: r.status, reportedAt: r.reported_at.toISOString(), dueOn: r.due_on,
    resolvedAt: r.resolved_at?.toISOString() ?? null })), await listCategories(db), bucharestDay(now));
}
