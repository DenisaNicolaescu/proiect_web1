// The SQL of the triage (Bucata 11), with parameters only (PATTERN-011): the queue of DS-004 (Q-025), a status change of DS-011
// (D-015) with the rows of the notification job (D-032), and the resolution photo (D-038).
import { bucharestDay, termen, triageOrder, type FilterStatus, type Status, type TriageQueue } from '@proiect/shared';
import type pg from 'pg';
import { duplicateMap } from '../merge/queries.js';
import { FROM, item, SELECT, type Row } from '../sesizari/queries.js';

type Db = pg.Pool | pg.ClientBase;
export const OPEN: FilterStatus[] = ['noua', 'confirmata', 'in-lucru'];
export type QueueFilters = { status?: FilterStatus[]; categorie?: number; strada?: string };

/** DS-004: never a fuzionată (D-005); by default the open ones; the order of Q-025, in code, as it needs the termen (D-037).
    open and late count every open sesizare, whatever the filters. */
export async function triageQueue(db: Db, f: QueueFilters, now: Date): Promise<TriageQueue> {
  const today = bucharestDay(now);
  const { rows } = await db.query<Row>(
    `${SELECT} ${FROM}
     WHERE s.status = ANY ($1) AND ($2::int IS NULL OR c.id = $2) AND ($3::text IS NULL OR s.street = $3)`,
    [f.status?.length ? f.status : OPEN, f.categorie ?? null, f.strada ?? null]);
  const { rows: open } = await db.query<{ due_on: string; status: Status }>(
    `SELECT status, due_on::text AS due_on FROM sesizari WHERE status = ANY ($1)`, [OPEN]);
  const late = open.filter(r => { const t = termen(r.status, r.due_on, today); return t !== null && 'over' in t; }).length;
  return { open: open.length, late, items: rows.map(r => item(r, today)).sort(triageOrder), duplicates: await duplicateMap(db, now) };
}

/** The status and the SLA of its category now, the row locked until the end of the transaction (Q-072), or undefined. */
export async function lockSesizare(c: pg.ClientBase, id: number) {
  const { rows: [r] } = await c.query<{ status: Status; sla_days: number }>(
    `SELECT s.status, c.sla_days FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id
     WHERE s.id = $1 FOR UPDATE OF s`, [id]);
  return r;
}

export type NewChange = { sesizareId: number; from: Status; to: Status; reason: string | null; photoId: number | null; by: number; dueOn: string | null };
/** The step, the new status (and, at a reopening, the new termen), and one row per Cetățean follower for the job (D-032); the
    followers of the sesizări merged into this one get the change too, once each (D-030 (4)). */
export async function saveChange(c: pg.ClientBase, ch: NewChange, now: Date): Promise<void> {
  const { rows: [r] } = await c.query<{ id: number }>(
    `INSERT INTO status_changes (sesizare_id, from_status, to_status, reason, photo_id, changed_by, changed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`, [ch.sesizareId, ch.from, ch.to, ch.reason, ch.photoId, ch.by, now]);
  await c.query('UPDATE sesizari SET status = $2, due_on = coalesce($3::date, due_on) WHERE id = $1', [ch.sesizareId, ch.to, ch.dueOn]);
  await c.query(
    `INSERT INTO notification_events (user_id, change_id, created_at)
     SELECT DISTINCT f.user_id, $2::int, $3::timestamptz FROM follows f JOIN users u ON u.id = f.user_id
     WHERE (f.sesizare_id = $1 OR f.sesizare_id IN (SELECT m.id FROM sesizari m WHERE m.merged_into_id = $1)) AND u.role = 'cetatean' AND u.notify`,
    [ch.sesizareId, r!.id, now]);
}

/** One JPEG of a resolution photo, read through its sesizare and status change (D-038): only the column asked for. */
export async function getChangePhoto(db: Db, id: number, changeId: number, size: 'thumb' | 'large'): Promise<Buffer | null> {
  const column = size === 'thumb' ? 'p.thumb' : 'p.large';
  const { rows: [r] } = await db.query<{ jpeg: Buffer }>(
    `SELECT ${column} AS jpeg FROM status_changes c JOIN photos p ON p.id = c.photo_id WHERE c.id = $2 AND c.sesizare_id = $1`, [id, changeId]);
  return r?.jpeg ?? null;
}
