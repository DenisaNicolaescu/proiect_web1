// Bucata 5: the seed of the 22 field sesizări (D-011, D-027, D-036) on the real PostGIS of D-023.
// The originals (.heic, local only, D-010) are replaced by a temporary folder: empty, so the seed takes the committed EXIF-free
// JPEGs, or with one photo made here with sharp and its GPS (PATTERN-009). The real run on the 22 originals is checked by hand.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import exifr from 'exifr';
import pg from 'pg';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { verifyPassword } from '../src/accounts/password.js';
import { FIELD_FILE } from '../src/seed/field.js';
import { seedCredentials, seedDatabase } from '../src/seed/seed.js';

const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL ?? '' });
const EMAIL = 'denisa@seed.test';
const PASSWORD = 'parola-seed';
const IDS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

const reset = async () => {
  await client.query('TRUNCATE notification_events, status_changes, comments, votes, follows, sesizari, photos');
  await client.query("DELETE FROM users WHERE email LIKE '%@seed.test'");
};
beforeAll(() => client.connect());
beforeEach(reset);
afterAll(async () => { await reset(); await client.end(); });

const emptyDir = () => mkdtempSync(join(tmpdir(), 'originale-'));

// Degrees as the rational numbers of EXIF, e.g. 45.81419 → "45/1 48/1 5108/100"
const dms = (deg: number) => {
  const d = Math.floor(deg), m = Math.floor((deg - d) * 60), s = Math.round(((deg - d) * 60 - m) * 60 * 100);
  return `${d}/1 ${m}/1 ${s}/100`;
};
// A phone photo with GPS, saved as the original of one sesizare (the type is read from its bytes, not its name)
const original = async (dir: string, id: number, lat: number, lon: number) => {
  const buf = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#7a8a6a' } }).jpeg()
    .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: dms(lat), GPSLongitudeRef: 'E', GPSLongitude: dms(lon) } }).toBuffer();
  writeFileSync(join(dir, `sesizare_${String(id).padStart(2, '0')}.heic`), buf);
};

const count = async (table: string) => Number((await client.query(`SELECT count(*) FROM ${table}`)).rows[0].count);

describe('seedDatabase', () => {
  test('22 sesizări nouă by "Denisa N.", with the Field.md numbers, a vote and a follow each (D-027, D-036)', async () => {
    const dir = emptyDir();
    await original(dir, 1, 45.81419, 24.13381); // #01 from an "original", its GPS at 0 m from Field.md
    expect(await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: dir }))
      .toEqual({ sesizari: 22, originals: 1 });

    const { rows: [author] } = await client.query('SELECT * FROM users WHERE email = $1', [EMAIL]);
    expect(author).toMatchObject({ name: 'Denisa N.', role: 'cetatean' });
    expect(author.email_confirmed_at).toBeInstanceOf(Date);
    expect(await verifyPassword(PASSWORD, author.password_hash)).toBe(true);

    const { rows } = await client.query(`SELECT id, status, author_id, anonymous, reper FROM sesizari ORDER BY id`);
    expect(rows.map(r => r.id)).toEqual(IDS);
    // D-036 (3): only #9 and #12 have a reper (the other street of their intersection)
    for (const r of rows)
      expect(r).toMatchObject({ status: 'noua', author_id: author.id, anonymous: false, reper: [9, 12].includes(r.id) ? expect.any(String) : null });

    const { rows: links } = await client.query(`
      SELECT (SELECT count(*) FROM votes v WHERE v.sesizare_id = s.id AND v.user_id = $1)::int AS votes,
             (SELECT count(*) FROM follows f WHERE f.sesizare_id = s.id AND f.user_id = $1)::int AS follows
      FROM sesizari s`, [author.id]);
    for (const l of links) expect(l).toEqual({ votes: 1, follows: 1 });
    expect(await count('votes')).toBe(22);
    expect(await count('follows')).toBe(22);
  });

  test('#01: its Field.md fields, its pin, and its termen from the SLA of its category (D-004, D-024)', async () => {
    await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: emptyDir() });
    const { rows: [s] } = await client.query(`
      SELECT s.title, s.street, s.reported_at, s.due_on::text, c.name AS category, sc.name AS subcategory,
             ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon
      FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id
      WHERE s.id = 1`);
    expect(s).toMatchObject({
      title: 'Asfalt surpat în jurul capacului de canal și bordură deteriorată', street: 'Strada Michelangelo',
      category: 'Străzi și iluminat', subcategory: 'Capac canalizare lipsă / defect', lat: 45.81419, lon: 24.13381,
      reported_at: new Date('2026-11-15T10:32:00Z'),
      due_on: '2026-12-30', // 30 working days from Sunday 15 Nov 2026, without 30 Nov, 1 Dec, 25 and 26 Dec
    });
    const { rows: [corner] } = await client.query('SELECT street, reper FROM sesizari WHERE id = 9');
    expect(corner).toEqual({ street: 'Strada Lisabona', reper: 'intersecția cu Strada Orhideelor' });
    const { rows: [dog] } = await client.query('SELECT due_on::text FROM sesizari WHERE id = 18');
    expect(dog.due_on).toBe('2026-11-18'); // Animale pe domeniu public: 3 working days
  });

  test('the photos stored are the large JPEG and the 320 × 240 thumbnail, without EXIF (D-011, D-034)', async () => {
    const dir = emptyDir();
    await original(dir, 1, 45.81419, 24.13381);
    await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: dir });
    const { rows } = await client.query('SELECT s.id, p.large, p.thumb FROM sesizari s JOIN photos p ON p.id = s.photo_id ORDER BY s.id');
    expect(rows).toHaveLength(22);
    for (const { id, large, thumb } of rows) {
      const [l, t] = [await sharp(large).metadata(), await sharp(thumb).metadata()];
      // #01 comes from the 1600 × 1200 "original", the others from the committed 960 × 1280 JPEGs
      expect([l.format, l.width, l.height]).toEqual(id === 1 ? ['jpeg', 1280, 960] : ['jpeg', 960, 1280]);
      expect([t.format, t.width, t.height]).toEqual(['jpeg', 320, 240]);
      for (const buf of [large, thumb]) expect(await exifr.parse(buf)).toBeUndefined();
    }
  });

  test('each photo row keeps its owner, the seed account, and the size of its large photo (D-042 (1), (9))', async () => {
    await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: emptyDir() });
    const { rows } = await client.query(
      'SELECT DISTINCT p.uploaded_by = s.author_id AS owner, p.width, p.height FROM sesizari s JOIN photos p ON p.id = s.photo_id');
    expect(rows).toEqual([{ owner: true, width: 960, height: 1280 }]);
  });

  test('the first sesizare reported in the app is #25 (D-036 (1))', async () => {
    // Another test file may have used the identity before this one; RESTART takes it back to the migration's START WITH
    await client.query('ALTER TABLE sesizari ALTER COLUMN id RESTART');
    await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: emptyDir() });
    await client.query('BEGIN');
    try {
      const { rows: [next] } = await client.query(`
        INSERT INTO sesizari (author_id, subcategory_id, title, description, street, location, photo_id, due_on)
        SELECT author_id, subcategory_id, title, description, street, location, photo_id, due_on FROM sesizari WHERE id = 1
        RETURNING id`);
      expect(next.id).toBe(25);
    } finally {
      await client.query('ROLLBACK');
    }
  });

  test('a second run is refused and changes nothing', async () => {
    await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: emptyDir() });
    await expect(seedDatabase(client, { email: 'alta@seed.test', password: PASSWORD, originalsDir: emptyDir() }))
      .rejects.toThrow(/are deja sesizări/);
    expect(await count('sesizari')).toBe(22);
    expect((await client.query("SELECT 1 FROM users WHERE email = 'alta@seed.test'")).rows).toHaveLength(0);
  });

  test('an original whose GPS is over 10 m from Field.md stops the seed, naming it, and writes nothing (D-011)', async () => {
    const dir = emptyDir();
    await original(dir, 1, 45.81479, 24.13206); // the point of #11, about 150 m from #01
    await expect(seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: dir })).rejects.toThrow(/#01.*10 m/);
    expect(await count('sesizari')).toBe(0);
    expect(await count('photos')).toBe(0);
    expect((await client.query('SELECT 1 FROM users WHERE email = $1', [EMAIL])).rows).toHaveLength(0);
  });

  // Review of PR #5: the names and the pins are checked before the photos (about 60 s with the originals). The original of #01
  // here is not a photo, so processing it first would fail with unsupported_type instead of the expected message.
  const brokenField = (from: string, to: string) => {
    const file = join(emptyDir(), 'Field.md');
    const text = readFileSync(FIELD_FILE, 'utf8');
    expect(text).toContain(from);
    writeFileSync(file, text.replace(from, to));
    return file;
  };
  const notAPhoto = () => {
    const dir = emptyDir();
    writeFileSync(join(dir, 'sesizare_01.heic'), 'nu e o poză');
    return dir;
  };

  test.each([
    ['a subcategory that does not exist', 'Subcategorie: Capac canalizare lipsă / defect', 'Subcategorie: Capac canalizare lipsa',
      /#01.*Capac canalizare lipsa/],
    ['a pin outside the area', 'Coordonate GPS: 45,81419° N, 24,13381° E', 'Coordonate GPS: 45,80419° N, 24,13381° E',
      /#01.*în afara ariei/],
    ['a street that is not one of the 16 of the area', 'Locatie: Strada Michelangelo', 'Locatie: Strada Londra',
      /#01.*Strada Londra/],
  ])('%s stops the seed before any photo is processed, and writes nothing', async (_, from, to, message) => {
    await expect(seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: notAPhoto(), fieldFile: brokenField(from, to) }))
      .rejects.toThrow(message);
    expect(await count('sesizari')).toBe(0);
    expect((await client.query('SELECT 1 FROM users WHERE email = $1', [EMAIL])).rows).toHaveLength(0);
  });

  test('an original 5 m from Field.md is accepted', async () => {
    const dir = emptyDir();
    await original(dir, 1, 45.81419 + 5 / 111_195, 24.13381);
    expect((await seedDatabase(client, { email: EMAIL, password: PASSWORD, originalsDir: dir })).originals).toBe(1);
  });
});

describe('seedCredentials (D-027 (2): read from the environment when the seed runs)', () => {
  test('reads SEED_EMAIL and SEED_PASSWORD', () => {
    expect(seedCredentials({ SEED_EMAIL: 'a@b.ro', SEED_PASSWORD: 'parola-seed' })).toEqual({ email: 'a@b.ro', password: 'parola-seed' });
  });

  test.each([
    [{ SEED_PASSWORD: 'parola-seed' }, /SEED_EMAIL/],
    [{ SEED_EMAIL: 'a@b.ro' }, /SEED_PASSWORD/],
    [{ SEED_EMAIL: 'a@b.ro', SEED_PASSWORD: '' }, /SEED_PASSWORD/],
  ])('a missing variable is refused: %o', (env, message) => {
    expect(() => seedCredentials(env)).toThrow(message);
  });
});
