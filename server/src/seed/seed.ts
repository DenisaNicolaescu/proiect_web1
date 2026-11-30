// The seed of the 22 field sesizări (D-011, D-027, D-036): every photo goes through processPhoto (PATTERN-009), the original
// .heic when it is on this machine (D-010), with its GPS checked against Field.md (10 m), otherwise the committed EXIF-free JPEG,
// without the GPS step. The size limit is skipped (Q-047). The names and the pins are checked first, then all photos are
// processed before anything is written; then one transaction writes the account "Denisa N.", the sesizări (nouă,
// D-027 (1)), the author's vote (Q-016) and follow.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addWorkingDays, bucharestDay } from '@proiect/shared';
import type pg from 'pg';
import { createAccount } from '../accounts/accounts.js';
import { checkPassword } from '../accounts/password.js';
import { processPhoto, type ProcessedPhoto } from '../photos/photo.js';
import { FIELD_FILE, parseField } from './field.js';

export const ORIGINALS_DIR = fileURLToPath(new URL('../../../docs/field_photos', import.meta.url));
export const FALLBACK_DIR = fileURLToPath(new URL('../../../docs/design/mocks/photos/large', import.meta.url));
export const SEED_AUTHOR = 'Denisa N.';
const GPS_TOLERANCE_M = 10;

type SeedOptions = { email: string; password: string; originalsDir?: string; fallbackDir?: string; fieldFile?: string };

/** D-027 (2): the account's email and password come from the environment when the seed runs, never from the repo. */
export function seedCredentials(env: Record<string, string | undefined>): { email: string; password: string } {
  for (const name of ['SEED_EMAIL', 'SEED_PASSWORD'])
    if (!env[name]) throw new Error(`${name} lipsește: completează-l în .env (vezi .env.example).`);
  return { email: env.SEED_EMAIL!, password: env.SEED_PASSWORD! };
}

// Metres between two points a few metres apart (equirectangular)
function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const k = Math.PI / 180;
  const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k);
  return Math.hypot(x, (b.lat - a.lat) * k) * 6_371_000;
}

export async function seedDatabase(client: pg.ClientBase, opts: SeedOptions): Promise<{ sesizari: number; originals: number }> {
  const { originalsDir = ORIGINALS_DIR, fallbackDir = FALLBACK_DIR, fieldFile = FIELD_FILE } = opts;
  checkPassword(opts.password);
  if ((await client.query('SELECT 1 FROM sesizari LIMIT 1')).rowCount)
    throw new Error('Baza are deja sesizări: seed-ul rulează doar pe o bază fără sesizări.');

  const reports = parseField(readFileSync(fieldFile, 'utf8'));
  const point = 'ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography';
  // The names, the pins and the streets are checked first (review of PR #5): a mistake in Field.md shows at once, not after the photos
  const subs: { id: number; sla_days: number }[] = [];
  for (const r of reports) {
    const label = `#${String(r.id).padStart(2, '0')}`;
    const { rows: [sub] } = await client.query<{ id: number; sla_days: number }>(
      `SELECT s.id, c.sla_days FROM subcategories s JOIN categories c ON c.id = s.category_id
       WHERE c.name = $1 AND s.name = $2`, [r.category, r.subcategory]);
    if (!sub) throw new Error(`Sesizarea ${label}: nu există „${r.category} / ${r.subcategory}” printre categorii (D-004).`);
    const { rows: [area] } = await client.query<{ inside: boolean }>(
      `SELECT ST_Covers(geom, ${point}) AS inside FROM neighbourhood_area`, [r.lon, r.lat]);
    if (!area?.inside) throw new Error(`Sesizarea ${label}: pinul e în afara ariei cartierului (D-009).`);
    // D-036 (3): the street is one of the 16 of the area, as for a report (D-014 (4))
    const { rowCount } = await client.query('SELECT 1 FROM streets WHERE in_area AND name = $1', [r.street]);
    if (!rowCount) throw new Error(`Sesizarea ${label}: „${r.street}” nu e una dintre cele 16 străzi ale ariei (D-014).`);
    subs.push(sub);
  }

  const photos: ProcessedPhoto[] = [];
  let originals = 0;
  // One at a time: a HEIC takes about 650 MB while it is decoded
  for (const r of reports) {
    const file = `sesizare_${String(r.id).padStart(2, '0')}`;
    const original = join(originalsDir, `${file}.heic`);
    const label = `#${String(r.id).padStart(2, '0')}`;
    if (existsSync(original)) {
      const photo = await processPhoto(readFileSync(original), { sizeLimit: false });
      if (!photo.gps) throw new Error(`Sesizarea ${label}: originalul nu are GPS, deci nu poate fi verificat față de Field.md.`);
      const d = metres(photo.gps, r);
      if (d > GPS_TOLERANCE_M)
        throw new Error(`Sesizarea ${label}: GPS-ul pozei e la ${Math.round(d)} m de Field.md (cel mult ${GPS_TOLERANCE_M} m, D-011).`);
      photos.push(photo);
      originals++;
    } else {
      photos.push(await processPhoto(readFileSync(join(fallbackDir, `${file}.jpg`)), { sizeLimit: false }));
    }
  }

  await client.query('BEGIN');
  try {
    const author = await createAccount(client,
      { email: opts.email, name: SEED_AUTHOR, password: opts.password, role: 'cetatean', confirmed: true });
    for (const [i, r] of reports.entries()) {
      const sub = subs[i]!;
      const photo = photos[i]!;
      const { rows: [p] } = await client.query<{ id: number }>(
        'INSERT INTO photos (large, thumb, uploaded_by, width, height) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [photo.large, photo.thumb, author, photo.width, photo.height]);
      await client.query(
        `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, reper, location, photo_id, reported_at, due_on)
         VALUES ($3, $4, $5, $6, $7, $8, $9, ${point}, $10, $11, $12)`,
        [r.lon, r.lat, r.id, author, sub.id, r.title, r.description, r.street, r.reper, p!.id, r.reportedAt,
          addWorkingDays(bucharestDay(r.reportedAt), sub.sla_days)]);
      await client.query('INSERT INTO votes (sesizare_id, user_id, created_at) VALUES ($1, $2, $3)', [r.id, author, r.reportedAt]);
      await client.query('INSERT INTO follows (sesizare_id, user_id, created_at) VALUES ($1, $2, $3)', [r.id, author, r.reportedAt]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
  return { sesizari: reports.length, originals };
}
