// The SQL of the merge and unmerge of DS-012 (Bucata 12, D-005, D-030), with parameters only (PATTERN-011). A merge keeps every row:
// it sets merged_into_id and status fuzionată on the secondary, and the numbers of a primary count the pair (a group of ids).
import { DUP_HOURS, DUP_METRES, bucharestDay, termen, type DuplicateCandidate, type MergeEffect, type MergePreview, type MergeSide, type Status,
  type UnmergePreview } from '@proiect/shared';
import type pg from 'pg';
import { FROM, SELECT, type Row } from '../sesizari/queries.js';

type Db = pg.Pool | pg.ClientBase;
const OPEN = ['noua', 'confirmata', 'in-lucru'];

/** D-030: two open sesizări of the same main category, both reported in the last 30 × 24 hours, strictly under 50 m (ST_DWithin for the
    GIST index, ST_Distance < 50 for exactly 50 m). `a` and `b` are the two sesizări; $1 is now, $2 the open statuses. */
const PAIR = `FROM sesizari a JOIN subcategories sa ON sa.id = a.subcategory_id, sesizari b JOIN subcategories sb ON sb.id = b.subcategory_id
  WHERE a.id <> b.id AND sa.category_id = sb.category_id AND a.status = ANY ($2) AND b.status = ANY ($2)
    AND a.reported_at >= $1::timestamptz - interval '${DUP_HOURS} hours' AND b.reported_at >= $1::timestamptz - interval '${DUP_HOURS} hours'
    AND ST_DWithin(a.location, b.location, ${DUP_METRES}) AND ST_Distance(a.location, b.location) < ${DUP_METRES}`;

/** The possible duplicates of a sesizare, nearest first (DS-002 "Posibile duplicate"). */
export async function candidates(db: Db, id: number, now: Date): Promise<DuplicateCandidate[]> {
  const { rows } = await db.query<DuplicateCandidate>(
    `SELECT b.id, b.title, b.status, b.street, round(ST_Distance(a.location, b.location))::int AS distance ${PAIR} AND a.id = $3
     ORDER BY ST_Distance(a.location, b.location), b.id`, [now, OPEN, id]);
  return rows;
}

/** The distance in whole metres of a pair that meets D-005 and D-030, or null. */
export async function pairDistance(db: Db, a: number, b: number, now: Date): Promise<number | null> {
  const { rows: [r] } = await db.query<{ distance: number }>(
    `SELECT round(ST_Distance(a.location, b.location))::int AS distance ${PAIR} AND a.id = $3 AND b.id = $4`, [now, OPEN, a, b]);
  return r?.distance ?? null;
}

/** DS-004: for each open sesizare with one, the closest possible duplicate ("Posibil duplicat", Q-071). */
export async function duplicateMap(db: Db, now: Date): Promise<Record<number, number>> {
  const { rows } = await db.query<{ id: number; other: number }>(
    `SELECT DISTINCT ON (a.id) a.id, b.id AS other ${PAIR} ORDER BY a.id, ST_Distance(a.location, b.location), b.id`, [now, OPEN]);
  return Object.fromEntries(rows.map(r => [r.id, r.other]));
}

/** The sesizare and every sesizare merged into it. */
async function group(db: Db, id: number): Promise<number[]> {
  const { rows } = await db.query<{ id: number }>('SELECT id FROM sesizari WHERE id = $1 OR merged_into_id = $1 ORDER BY id', [id]);
  return rows.map(r => r.id);
}

type Tally = { votes: number; comments: number; followers: number };
/** Unique Cetățean accounts that voted or follow, and the comments, over a set of sesizări (D-005: COUNT DISTINCT user_id; D-022). */
async function tally(db: Db, ids: number[]): Promise<Tally> {
  const { rows: [r] } = await db.query<Tally>(
    `SELECT (SELECT count(DISTINCT v.user_id) FROM votes v JOIN users u ON u.id = v.user_id WHERE v.sesizare_id = ANY ($1) AND u.role = 'cetatean')::int AS votes,
       (SELECT count(*) FROM comments WHERE sesizare_id = ANY ($1))::int AS comments,
       (SELECT count(DISTINCT f.user_id) FROM follows f JOIN users u ON u.id = f.user_id WHERE f.sesizare_id = ANY ($1) AND u.role = 'cetatean')::int AS followers`, [ids]);
  return r!;
}

async function side(db: Db, id: number, now: Date, ids: number[], as?: Status): Promise<MergeSide | null> {
  const { rows: [r] } = await db.query<Row>(`${SELECT} ${FROM} WHERE s.id = $1`, [id]);
  if (!r) return null;
  const status = as ?? r.status, t = await tally(db, ids);
  return { id, title: r.title, status, category: r.category, street: r.street, reportedAt: r.reported_at.toISOString(),
    termen: termen(status, r.due_on, bucharestDay(now)), ...t };
}

/** What the pair would hold with `primary`: unique people, and how many accounts are on both sides. */
async function effect(db: Db, primary: number, secondary: number): Promise<MergeEffect> {
  const p = await group(db, primary), both = await tally(db, [...p, secondary]), a = await tally(db, p), b = await tally(db, [secondary]);
  return { votes: both.votes, commonVotes: a.votes + b.votes - both.votes, comments: both.comments,
    followers: both.followers, commonFollowers: a.followers + b.followers - both.followers };
}

/** GET merge-preview: both sides and the effect of each choice of primary; null when a sesizare is missing. */
export async function mergePreview(db: Db, a: number, b: number, distance: number, now: Date): Promise<MergePreview | null> {
  const sa = await side(db, a, now, await group(db, a)), sb = await side(db, b, now, await group(db, b));
  if (!sa || !sb) return null;
  return { distance, a: sa, b: sb, effects: { [a]: await effect(db, a, b), [b]: await effect(db, b, a) } };
}

/** The last merge step of a sesizare: the status it had, its primary and when. */
async function lastMerge(db: Db, id: number) {
  const { rows: [r] } = await db.query<{ from: Status; primary: number; at: Date }>(
    `SELECT from_status AS "from", other_id AS "primary", changed_at AS at FROM status_changes
     WHERE sesizare_id = $1 AND to_status = 'fuzionata' ORDER BY id DESC LIMIT 1`, [id]);
  return r;
}

/** GET unmerge-preview for the secondary `id`; null when it is not merged. */
export async function unmergePreview(db: Db, id: number, now: Date): Promise<UnmergePreview | 'missing' | 'not_merged'> {
  const { rows: [s] } = await db.query<{ status: Status; merged_into_id: number | null }>('SELECT status, merged_into_id FROM sesizari WHERE id = $1', [id]);
  if (!s) return 'missing';
  const m = s.merged_into_id === null ? undefined : await lastMerge(db, id);
  if (!m) return 'not_merged';
  const secondary = await side(db, id, now, [id], m.from), primary = await side(db, m.primary, now, await group(db, m.primary));
  const after = await tally(db, (await group(db, m.primary)).filter(x => x !== id));
  return { at: m.at.toISOString(), secondary: secondary!, primary: primary!, primaryAfter: after };
}

export type MergeOutcome = 'missing' | 'not_duplicates' | 'has_merges' | { already: number };
/** One transaction: the rows of the pair are locked, the secondary first of the two by id (Q-067: a vote, follow or comment waits
    for the end and then finds it fuzionată). The step, the new status and the rows for the followers of the secondary (D-015, D-032). */
export async function merge(c: pg.ClientBase, secondary: number, primary: number, by: number, now: Date): Promise<MergeOutcome | 'merged'> {
  const lock = async (id: number) => (await c.query<{ status: Status; merged_into_id: number | null }>(
    'SELECT status, merged_into_id FROM sesizari WHERE id = $1 FOR UPDATE', [id])).rows[0];
  const [lo, hi] = secondary < primary ? [secondary, primary] : [primary, secondary];
  const rows = new Map<number, Awaited<ReturnType<typeof lock>>>();
  for (const id of new Set([lo, hi])) rows.set(id, await lock(id));
  const s = rows.get(secondary);
  if (!s) return 'missing';
  if (s.status === 'fuzionata') return { already: s.merged_into_id ?? 0 };
  if (secondary === primary || !rows.get(primary) || (await pairDistance(c, secondary, primary, now)) === null) return 'not_duplicates';
  if ((await c.query('SELECT 1 FROM sesizari WHERE merged_into_id = $1', [secondary])).rowCount) return 'has_merges';
  await step(c, { id: secondary, from: s.status, to: 'fuzionata', primary, by, intoId: primary }, now);
  return 'merged';
}

/** The unmerge of the secondary: it takes back the status it had before the merge, from the step that merged it. */
export async function unmerge(c: pg.ClientBase, secondary: number, by: number, now: Date): Promise<'missing' | 'not_merged' | 'unmerged'> {
  const { rows: [s] } = await c.query<{ status: Status; merged_into_id: number | null }>('SELECT status, merged_into_id FROM sesizari WHERE id = $1 FOR UPDATE', [secondary]);
  if (!s) return 'missing';
  const m = s.status === 'fuzionata' && s.merged_into_id !== null ? await lastMerge(c, secondary) : undefined;
  if (!m) return 'not_merged';
  await step(c, { id: secondary, from: 'fuzionata', to: m.from, primary: m.primary, by, intoId: null }, now);
  return 'unmerged';
}

type Step = { id: number; from: Status; to: Status; primary: number; by: number; intoId: number | null };
/** The status step of the secondary, its new status and link, and one row per Cetățean follower of the secondary for the job (D-032). */
async function step(c: pg.ClientBase, s: Step, now: Date): Promise<void> {
  const { rows: [h] } = await c.query<{ id: number }>(
    `INSERT INTO status_changes (sesizare_id, from_status, to_status, other_id, changed_by, changed_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [s.id, s.from, s.to, s.primary, s.by, now]);
  await c.query('UPDATE sesizari SET status = $2, merged_into_id = $3 WHERE id = $1', [s.id, s.to, s.intoId]);
  await c.query(
    `INSERT INTO notification_events (user_id, change_id, created_at)
     SELECT f.user_id, $2, $3 FROM follows f JOIN users u ON u.id = f.user_id WHERE f.sesizare_id = $1 AND u.role = 'cetatean' AND u.notify`, [s.id, h!.id, now]);
}
