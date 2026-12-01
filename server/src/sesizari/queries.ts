// The SQL of the public API (D-038). The lists never join `photos`: a card's thumbnail comes from its own endpoint, which
// reads only the `thumb` column (review of PR #5). Dates the client sends are never used: the age filter is an enum (Q-011).
// Votes count Cetățean accounts only: a vote kept from before a promotion to Operator or Admin does not count (D-022). A primary counts
// the votes of the sesizări merged into it, once per account (D-005, Bucata 12).
import { bucharestDay, termen, type AgeFilter, type Category, type Comment, type FilterStatus, type MergedInto, type Role, type SesizareDetail, type SesizareList,
  type MyListItem, type MySesizari, type SesizareListItem, type Status, type StatusChange, type Subcategory, type TriageInfo, type Viewer } from '@proiect/shared';
import type pg from 'pg';

export type ListFilters = { categorie?: number; status?: FilterStatus[]; raportata?: AgeFilter };

export type Row = { id: number; title: string; status: Status; category: string; subcategory: string; street: string; lat: number; lon: number;
  reported_at: Date; due_on: string; votes: number };

export const SELECT = `SELECT s.id, s.title, s.status, c.name AS category, sc.name AS subcategory, s.street,
    ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon, s.reported_at, s.due_on::text AS due_on,
    (SELECT count(DISTINCT v.user_id) FROM votes v JOIN users vu ON vu.id = v.user_id
      WHERE (v.sesizare_id = s.id OR v.sesizare_id IN (SELECT m.id FROM sesizari m WHERE m.merged_into_id = s.id)) AND vu.role = 'cetatean')::int AS votes`;
export const FROM = `FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id`;
// "Raportată" (Q-011): the report day in Bucharest (D-024 (4)) against today's day there; 3 months as calendar months
const AGE = `CASE $3::text
    WHEN '7z' THEN (s.reported_at AT TIME ZONE 'Europe/Bucharest')::date >= $4::date - 7
    WHEN '30z' THEN (s.reported_at AT TIME ZONE 'Europe/Bucharest')::date >= $4::date - 30
    WHEN '3l' THEN s.reported_at >= $5::timestamptz - interval '3 months'
    WHEN 'peste-3l' THEN s.reported_at < $5::timestamptz - interval '3 months'
    ELSE true END`;

export const item = (r: Row, today: string): SesizareListItem => ({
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

/** DS-009 (Bucata 14): what an account reported and what it follows, every status (a fuzionată shows "Unită cu #N", D-005), newest
    first by report date in both (Q-032). Only the account's own id is used; `mine` tells what it reported, and `anonymous` is sent to its author alone
    (Q-018): a followed sesizare of another account is never marked anonymous. */
export async function mySesizari(db: pg.Pool | pg.ClientBase, userId: number, now: Date): Promise<MySesizari> {
  const today = bucharestDay(now);
  const list = async (where: string): Promise<MyListItem[]> => {
    const { rows } = await db.query<Row & { mine: boolean; anonymous: boolean; merged_into_id: number | null }>(
      `${SELECT}, (s.author_id = $1) AS mine, (s.author_id = $1 AND s.anonymous) AS anonymous, s.merged_into_id ${FROM} WHERE ${where} ORDER BY s.reported_at DESC, s.id DESC`, [userId]);
    return rows.map(r => ({ ...item(r, today), mine: r.mine, anonymous: r.anonymous, mergedInto: r.merged_into_id }));
  };
  return {
    reported: await list('s.author_id = $1'),
    following: await list('s.id IN (SELECT f.sesizare_id FROM follows f WHERE f.user_id = $1)'),
  };
}

/** The name a comment shows (Q-063, Q-064): "Operator" for one written by an Operator or Admin, "Cetățean anonim" for the
    author of an anonymous sesizare, otherwise the account's name; never the email. Needs `c` (comments), `s`, `u` (its user). */
export const COMMENT_AUTHOR = `CASE WHEN c.by_operator THEN 'Operator' WHEN s.anonymous AND c.user_id = s.author_id THEN 'Cetățean anonim'
    ELSE u.name END`;
export type CommentRow = { id: number; author: string; by_operator: boolean; text: string; created_at: Date };
export const toComment = (r: CommentRow): Comment =>
  ({ id: r.id, author: r.author, byOperator: r.by_operator, text: r.text, createdAt: r.created_at.toISOString() });

/** DS-002: every comment, oldest first (Q-066); those written on a sesizare merged into this one come marked `from` (D-005). */
export async function listComments(db: pg.Pool | pg.ClientBase, id: number): Promise<Comment[]> {
  const { rows } = await db.query<CommentRow & { sesizare_id: number }>(
    `SELECT c.id, ${COMMENT_AUTHOR} AS author, c.by_operator, c.text, c.created_at, c.sesizare_id
     FROM comments c JOIN sesizari s ON s.id = c.sesizare_id JOIN users u ON u.id = c.user_id
     WHERE c.sesizare_id = $1 OR s.merged_into_id = $1 ORDER BY c.created_at, c.id`, [id]);
  return rows.map(r => ({ ...toComment(r), ...(r.sesizare_id !== id ? { from: r.sesizare_id } : {}) }));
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

/** DS-002: every status change, oldest first (Bucata 11). Who made it is not sent: every step shows "Operator" (Q-073). A merge and an
    unmerge (Bucata 12) are steps of the secondary and show on the primary too, with the pair in `merge`. */
export async function listHistory(db: pg.Pool | pg.ClientBase, id: number): Promise<StatusChange[]> {
  const { rows } = await db.query<{ id: number; from: Status; to: Status; reason: string | null; photo: boolean; at: Date; secondary: number; primary: number | null }>(
    `SELECT id, from_status AS "from", to_status AS "to", reason, photo_id IS NOT NULL AS photo, changed_at AS at,
       sesizare_id AS secondary, other_id AS "primary"
     FROM status_changes WHERE sesizare_id = $1 OR other_id = $1 ORDER BY changed_at, id`, [id]);
  return rows.map(({ secondary, primary, ...r }) => ({ ...r, at: r.at.toISOString(), ...(primary !== null ? { merge: { secondary, primary } } : {}) }));
}

/** The sesizări merged into this one now, oldest merge first (DS-002: their photos "Din #N", "Anulează unirea"). */
async function listMerges(db: pg.Pool | pg.ClientBase, id: number): Promise<MergedInto[]> {
  const { rows } = await db.query<{ id: number; title: string; at: Date }>(
    `SELECT m.id, m.title, (SELECT h.changed_at FROM status_changes h WHERE h.sesizare_id = m.id AND h.to_status = 'fuzionata' ORDER BY h.id DESC LIMIT 1) AS at
     FROM sesizari m WHERE m.merged_into_id = $1 ORDER BY at, m.id`, [id]);
  return rows.map(r => ({ id: r.id, title: r.title, at: r.at.toISOString() }));
}

/** DS-002 and DS-011 for an Operator or Admin: the Cetățean followers, who get the email of a change (D-022, D-032), and the
    SLA of the category now (D-004). */
async function triageInfo(db: pg.Pool, id: number): Promise<TriageInfo> {
  const { rows: [r] } = await db.query<TriageInfo>(
    `SELECT (SELECT count(DISTINCT f.user_id) FROM follows f JOIN users u ON u.id = f.user_id
         WHERE (f.sesizare_id = s.id OR f.sesizare_id IN (SELECT m.id FROM sesizari m WHERE m.merged_into_id = s.id)) AND u.role = 'cetatean')::int AS followers,
       c.sla_days AS "slaDays"
     FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id WHERE s.id = $1`, [id]);
  return r!;
}

/** DS-002: the author's name, never the email; null for an anonymous sesizare (D-006, Q-018). The size of the large photo,
    for <img>, without reading it (D-042 (9)). The comments, the status history, what `user` (the signed-in account, or null)
    has done, and for an Operator or Admin the triage figures. */
export async function getSesizare(db: pg.Pool, id: number, now: Date, user: { id: number; role: Role } | null = null): Promise<SesizareDetail | null> {
  const { rows: [r] } = await db.query<Row & { description: string; reper: string | null; author: string | null;
    width: number | null; height: number | null; merged_into_id: number | null }>(
    `${SELECT}, s.description, s.reper, CASE WHEN s.anonymous THEN NULL ELSE u.name END AS author, p.width, p.height, s.merged_into_id
     ${FROM} JOIN users u ON u.id = s.author_id JOIN photos p ON p.id = s.photo_id WHERE s.id = $1`, [id]);
  if (!r) return null;
  // The five reads depend only on the id: they run together
  const [history, comments, viewer, merges, triage] = await Promise.all([
    listHistory(db, id), listComments(db, id), viewerOf(db, id, user?.id ?? null), listMerges(db, id),
    user && user.role !== 'cetatean' ? triageInfo(db, id) : null,
  ]);
  return { ...item(r, bucharestDay(now)), description: r.description, reper: r.reper, author: r.author,
    photoWidth: r.width, photoHeight: r.height, comments, viewer,
    history, statusSince: history.filter(h => h.merge?.primary !== id).at(-1)?.at ?? r.reported_at.toISOString(),
    mergedInto: r.merged_into_id, merges,
    triage };
}

/** One JPEG of a sesizare's photo (D-034), read through the sesizare (D-038): only the column asked for. */
export async function getPhoto(db: pg.Pool, id: number, size: 'thumb' | 'large'): Promise<Buffer | null> {
  const column = size === 'thumb' ? 'p.thumb' : 'p.large';
  const { rows: [r] } = await db.query<{ jpeg: Buffer }>(
    `SELECT ${column} AS jpeg FROM sesizari s JOIN photos p ON p.id = s.photo_id WHERE s.id = $1`, [id]);
  return r?.jpeg ?? null;
}

/** The categories by SLA, then by id (Q-046). `forReport`: without the ones an Admin hid from the report form (D-021 (3)); the filters and the statistics keep them. */
export async function listCategories(db: pg.Pool, forReport = false): Promise<Category[]> {
  const { rows } = await db.query<Category>(`SELECT id, name, sla_days AS "slaDays" FROM categories ${forReport ? 'WHERE NOT hidden' : ''} ORDER BY sla_days, id`);
  return rows;
}

/** DS-003: every subcategory with its category, by id (Q-046); `forReport`: only those the form still offers. */
export async function listSubcategories(db: pg.Pool, forReport = false): Promise<Subcategory[]> {
  const { rows } = await db.query<Subcategory>(`SELECT sc.id, sc.category_id AS "categoryId", sc.name FROM subcategories sc JOIN categories c ON c.id = sc.category_id
    ${forReport ? 'WHERE NOT sc.hidden AND NOT c.hidden' : ''} ORDER BY sc.id`);
  return rows;
}
