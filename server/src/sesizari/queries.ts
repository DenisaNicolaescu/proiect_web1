// The SQL of the public API (D-038). The lists never join `photos`: a card's thumbnail comes from its own endpoint, which
// reads only the `thumb` column (review of PR #5). Dates the client sends are never used: the age filter is an enum (Q-011).
// Votes count Cetățean accounts only: a vote kept from before a promotion to Operator or Admin does not count (D-022).
import { bucharestDay, termen, type AgeFilter, type Category, type Comment, type FilterStatus, type SesizareDetail, type SesizareList,
  type SesizareListItem, type Status, type Subcategory, type Viewer } from '@proiect/shared';
import type pg from 'pg';

export type ListFilters = { categorie?: number; status?: FilterStatus[]; raportata?: AgeFilter };

type Row = { id: number; title: string; status: Status; category: string; subcategory: string; street: string; lat: number; lon: number;
  reported_at: Date; due_on: string; votes: number };

const SELECT = `SELECT s.id, s.title, s.status, c.name AS category, sc.name AS subcategory, s.street,
    ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon, s.reported_at, s.due_on::text AS due_on,
    (SELECT count(DISTINCT v.user_id) FROM votes v JOIN users vu ON vu.id = v.user_id
      WHERE v.sesizare_id = s.id AND vu.role = 'cetatean')::int AS votes`;
const FROM = `FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id`;
// "Raportată" (Q-011): the report day in Bucharest (D-024 (4)) against today's day there; 3 months as calendar months
const AGE = `CASE $3::text
    WHEN '7z' THEN (s.reported_at AT TIME ZONE 'Europe/Bucharest')::date >= $4::date - 7
    WHEN '30z' THEN (s.reported_at AT TIME ZONE 'Europe/Bucharest')::date >= $4::date - 30
    WHEN '3l' THEN s.reported_at >= $5::timestamptz - interval '3 months'
    WHEN 'peste-3l' THEN s.reported_at < $5::timestamptz - interval '3 months'
    ELSE true END`;

const item = (r: Row, today: string): SesizareListItem => ({
  id: r.id, title: r.title, status: r.status, category: r.category, subcategory: r.subcategory, street: r.street,
  lat: r.lat, lon: r.lon, reportedAt: r.reported_at.toISOString(), termen: termen(r.status, r.due_on, today), votes: r.votes,
});

/** DS-001: every sesizare but the fuzionate (D-005), newest first (Q-015); total counts them without the filters. */
export async function listSesizari(db: pg.Pool | pg.ClientBase, f: ListFilters, now: Date): Promise<SesizareList> {
  const today = bucharestDay(now);
  const { rows } = await db.query<Row>(
    `${SELECT} ${FROM}
     WHERE s.status <> 'fuzionata' AND ($1::int IS NULL OR c.id = $1) AND ($2::text[] IS NULL OR s.status = ANY ($2))
       AND ${AGE}
     ORDER BY s.reported_at DESC, s.id DESC`,
    [f.categorie ?? null, f.status?.length ? f.status : null, f.raportata ?? 'oricand', today, now]);
  const { rows: [count] } = await db.query<{ total: number }>("SELECT count(*)::int AS total FROM sesizari WHERE status <> 'fuzionata'");
  return { total: count!.total, items: rows.map(r => item(r, today)) };
}

/** The name a comment shows (Q-063, Q-064): "Operator" for one written by an Operator or Admin, "Cetățean anonim" for the
    author of an anonymous sesizare, otherwise the account's name; never the email. Needs `c` (comments), `s`, `u` (its user). */
export const COMMENT_AUTHOR = `CASE WHEN c.by_operator THEN 'Operator' WHEN s.anonymous AND c.user_id = s.author_id THEN 'Cetățean anonim'
    ELSE u.name END`;
export type CommentRow = { id: number; author: string; by_operator: boolean; text: string; created_at: Date };
export const toComment = (r: CommentRow): Comment =>
  ({ id: r.id, author: r.author, byOperator: r.by_operator, text: r.text, createdAt: r.created_at.toISOString() });

/** DS-002: every comment, oldest first (Q-066). */
export async function listComments(db: pg.Pool | pg.ClientBase, id: number): Promise<Comment[]> {
  const { rows } = await db.query<CommentRow>(
    `SELECT c.id, ${COMMENT_AUTHOR} AS author, c.by_operator, c.text, c.created_at
     FROM comments c JOIN sesizari s ON s.id = c.sesizare_id JOIN users u ON u.id = c.user_id
     WHERE c.sesizare_id = $1 ORDER BY c.created_at, c.id`, [id]);
  return rows.map(toComment);
}

/** What the signed-in account has done on a sesizare (Bucata 10); null for a Vizitator. */
async function viewerOf(db: pg.Pool, id: number, userId: number | null): Promise<Viewer | null> {
  if (userId === null) return null;
  const { rows: [r] } = await db.query<Viewer>(
    `SELECT EXISTS (SELECT 1 FROM votes WHERE sesizare_id = $1 AND user_id = $2) AS voted,
       EXISTS (SELECT 1 FROM follows WHERE sesizare_id = $1 AND user_id = $2) AS following,
       EXISTS (SELECT 1 FROM sesizari WHERE id = $1 AND author_id = $2) AS author`, [id, userId]);
  return r!;
}

/** DS-002: the author's name, never the email; null for an anonymous sesizare (D-006, Q-018). The size of the large photo,
    for <img>, without reading it (D-042 (9)). The comments, and what `userId` (the signed-in account, or null) has done. */
export async function getSesizare(db: pg.Pool, id: number, now: Date, userId: number | null = null): Promise<SesizareDetail | null> {
  const { rows: [r] } = await db.query<Row & { description: string; reper: string | null; author: string | null;
    width: number | null; height: number | null }>(
    `${SELECT}, s.description, s.reper, CASE WHEN s.anonymous THEN NULL ELSE u.name END AS author, p.width, p.height
     ${FROM} JOIN users u ON u.id = s.author_id JOIN photos p ON p.id = s.photo_id WHERE s.id = $1`, [id]);
  if (!r) return null;
  return { ...item(r, bucharestDay(now)), description: r.description, reper: r.reper, author: r.author,
    photoWidth: r.width, photoHeight: r.height, comments: await listComments(db, id), viewer: await viewerOf(db, id, userId) };
}

/** One JPEG of a sesizare's photo (D-034), read through the sesizare (D-038): only the column asked for. */
export async function getPhoto(db: pg.Pool, id: number, size: 'thumb' | 'large'): Promise<Buffer | null> {
  const column = size === 'thumb' ? 'p.thumb' : 'p.large';
  const { rows: [r] } = await db.query<{ jpeg: Buffer }>(
    `SELECT ${column} AS jpeg FROM sesizari s JOIN photos p ON p.id = s.photo_id WHERE s.id = $1`, [id]);
  return r?.jpeg ?? null;
}

/** The categories by SLA, then by id (Q-046). */
export async function listCategories(db: pg.Pool): Promise<Category[]> {
  const { rows } = await db.query<Category>('SELECT id, name, sla_days AS "slaDays" FROM categories ORDER BY sla_days, id');
  return rows;
}

/** DS-003: every subcategory with its category, by id (Q-046). */
export async function listSubcategories(db: pg.Pool): Promise<Subcategory[]> {
  const { rows } = await db.query<Subcategory>('SELECT id, category_id AS "categoryId", name FROM subcategories ORDER BY id');
  return rows;
}
