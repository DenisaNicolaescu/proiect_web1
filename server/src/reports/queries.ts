// The SQL of reporting (D-033, D-042) and of the duplicate suggestion (D-005, D-030), with parameters only (PATTERN-011).
import { DUP_HOURS, DUP_METRES, type Duplicate } from '@proiect/shared';
import type pg from 'pg';
import type { ProcessedPhoto } from '../photos/photo.js';

type Db = pg.Pool | pg.ClientBase;
const DAY_MS = 24 * 60 * 60_000;

/** D-030: same main category, open (nouă, confirmată, în lucru), reported in the last 30 × 24 hours, strictly under 50 m.
    ST_DWithin lets PostGIS use the GIST index; ST_Distance < 50 leaves out exactly 50 m. Parameters: $1 lon, $2 lat,
    $3 the category id, $4 now. The measurement (D-023) runs this same text. */
export const DUPLICATE_SQL = `SELECT s.id, s.title, s.status, sc.name AS subcategory, s.street, round(ST_Distance(s.location, p.g))::int AS distance,
    ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon
  FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id,
    (SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS g) p
  WHERE sc.category_id = $3 AND s.status IN ('noua', 'confirmata', 'in-lucru')
    AND s.reported_at >= $4::timestamptz - interval '${DUP_HOURS} hours'
    AND ST_DWithin(s.location, p.g, ${DUP_METRES}) AND ST_Distance(s.location, p.g) < ${DUP_METRES}
  ORDER BY ST_Distance(s.location, p.g), s.id`;

export async function duplicates(db: Db, p: { lat: number; lon: number }, categoryId: number, now: Date): Promise<Duplicate[]> {
  return (await db.query<Duplicate>(DUPLICATE_SQL, [p.lon, p.lat, categoryId, now])).rows;
}

/** D-042 (4): the uploads over 24 hours old that nothing uses: no sesizare, and no status change (the resolution photo of DS-011).
    A row a report is claiming at that moment (locked by claimUpload) is skipped (SKIP LOCKED). If that report commits between
    this statement's snapshot and the delete, the foreign key refuses the delete (23503): the cleanup then waits for the next
    upload, and the upload itself goes on. */
export const deleteOldUploads = (db: Db, now: Date) => db.query(
  `DELETE FROM photos WHERE id IN (SELECT p.id FROM photos p WHERE p.created_at < $1
     AND NOT EXISTS (SELECT 1 FROM sesizari s WHERE s.photo_id = p.id)
     AND NOT EXISTS (SELECT 1 FROM status_changes c WHERE c.photo_id = p.id) FOR UPDATE SKIP LOCKED)`,
  [new Date(now.getTime() - DAY_MS)]).catch((err: { code?: string }) => { if (err.code !== '23503') throw err; });

export async function saveUpload(db: Db, userId: number, photo: ProcessedPhoto, now: Date): Promise<number> {
  const { rows: [r] } = await db.query<{ id: number }>(
    `INSERT INTO photos (large, thumb, uploaded_by, width, height, created_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [photo.large, photo.thumb, userId, photo.width, photo.height, now]);
  return r!.id;
}

/** The subcategory's SLA and whether the pin is inside the area (ST_Covers, D-009); undefined for an unknown subcategory, or one an Admin hid from the form (D-021 (3)). */
export async function reportContext(db: Db, subcategoryId: number, p: { lat: number; lon: number }) {
  const { rows: [r] } = await db.query<{ sla_days: number; inside: boolean }>(
    `SELECT c.sla_days, (SELECT ST_Covers(a.geom, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography) FROM neighbourhood_area a) AS inside
     FROM subcategories sc JOIN categories c ON c.id = sc.category_id WHERE sc.id = $1 AND NOT sc.hidden AND NOT c.hidden`, [subcategoryId, p.lon, p.lat]);
  return r;
}

/** D-042 (6), inside the transaction of a report or a resolution (DS-011): the upload is this account's, at most 24 hours old
    and used by no sesizare and no status change. The row is locked, so two requests with the same upload at once use it once. */
export async function claimUpload(client: pg.ClientBase, uploadId: number, userId: number, now: Date): Promise<boolean> {
  const { rowCount } = await client.query(
    'SELECT 1 FROM photos WHERE id = $1 AND uploaded_by = $2 AND created_at >= $3 FOR UPDATE', [uploadId, userId, new Date(now.getTime() - DAY_MS)]);
  if (!rowCount) return false;
  return !(await client.query(
    'SELECT 1 FROM sesizari WHERE photo_id = $1 UNION ALL SELECT 1 FROM status_changes WHERE photo_id = $1', [uploadId])).rowCount;
}

export type NewSesizare = {
  authorId: number; subcategoryId: number; title: string; description: string; street: string; reper: string | null;
  lat: number; lon: number; anonymous: boolean; photoId: number; dueOn: string;
};
/** The sesizare nouă, the author's vote (Q-016) and follow (D-027 (1) for every report), all at `now`. */
export async function insertSesizare(client: pg.ClientBase, s: NewSesizare, now: Date): Promise<number> {
  const { rows: [r] } = await client.query<{ id: number }>(
    `INSERT INTO sesizari (author_id, subcategory_id, title, description, street, reper, location, anonymous, photo_id, reported_at, due_on)
     VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($7, $8), 4326)::geography, $9, $10, $11, $12) RETURNING id`,
    [s.authorId, s.subcategoryId, s.title, s.description, s.street, s.reper, s.lon, s.lat, s.anonymous, s.photoId, now, s.dueOn]);
  const id = r!.id;
  await client.query('INSERT INTO votes (sesizare_id, user_id, created_at) VALUES ($1, $2, $3)', [id, s.authorId, now]);
  await client.query('INSERT INTO follows (sesizare_id, user_id, created_at) VALUES ($1, $2, $3)', [id, s.authorId, now]);
  return id;
}
