// Bucata 13: the notification job (D-032, D-020), the unsubscribe link (D-019) and the cleanup of expired sessions and
// links (review of PR #8), on the real PostGIS of D-023. The job takes the clock and the mail as arguments, so a test moves
// the clock and reads the messages instead of waiting five minutes or opening an SMTP connection.
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createAccount } from '../src/accounts/accounts.js';
import { createSession, issueToken } from '../src/accounts/queries.js';
import type { MailMessage } from '../src/accounts/mail.js';
import { buildServer } from '../src/app.js';
import { deleteExpired, runNotificationJob } from '../src/notifications/job.js';

const url = process.env.TEST_DATABASE_URL ?? '';
const client = new pg.Client({ connectionString: url });
const db = new pg.Pool({ connectionString: url });
const START = new Date('2026-11-25T10:00:00Z').getTime(); // a Wednesday, 12:00 in Bucharest
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
const APP = 'http://app.test';

const TABLES = 'notification_events, status_changes, comments, votes, follows, sesizari, photos';
const reset = async () => {
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("DELETE FROM users WHERE email LIKE '%@notif.test'");
};

type Account = { id: number; cookie: string };
let ana: Account, ion: Account, maria: Account, operator: Account, admin: Account;
const account = async (email: string, name: string, role: 'cetatean' | 'operator' | 'admin', confirmed = true): Promise<Account> => {
  const id = await createAccount(client, { email, name, password: 'parola-notif', role, confirmed });
  return { id, cookie: `sid=${await createSession(client, id, new Date(START), 365 * DAY)}` };
};
let photo = 0, sub = 0;
let now = START;
let app: FastifyInstance;
let sent: MailMessage[];
const mail = async (m: MailMessage) => { sent.push(m); };
const job = (at = now) => runNotificationJob({ db, mail, now: new Date(at), appUrl: APP });

beforeAll(async () => {
  await client.connect();
  await reset();
  ana = await account('ana@notif.test', 'Ana Popescu', 'cetatean');
  ion = await account('ion@notif.test', 'Ion Marin', 'cetatean');
  maria = await account('maria@notif.test', 'Maria Ionescu', 'cetatean');
  operator = await account('op@notif.test', 'Oana Operator', 'operator');
  admin = await account('adm@notif.test', 'Adi Admin', 'admin');
  sub = (await client.query<{ id: number }>(
    `SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.name = 'Salubritate' AND s.name = 'Deșeuri abandonate'`)).rows[0]!.id;
});
beforeEach(async () => {
  now = START;
  sent = [];
  app = buildServer({ db, now: () => new Date(now), mail, appUrl: APP });
  await client.query(`TRUNCATE ${TABLES}`);
  await client.query("UPDATE users SET notify = true WHERE email LIKE '%@notif.test'");
  photo = (await client.query<{ id: number }>("INSERT INTO photos (large, thumb) VALUES ('\\x00', '\\x00') RETURNING id")).rows[0]!.id;
});
afterEach(async () => { await app.close(); });
afterAll(async () => { await reset(); await client.end(); await db.end(); });

const sesizare = (id: number, status = 'noua', due = '2026-12-02') => client.query(
  `INSERT INTO sesizari (id, author_id, subcategory_id, title, description, street, location, status, photo_id, reported_at, due_on)
   VALUES ($1, $2, $3, $4, 'Descrierea sesizării de test.', 'Strada Oslo', ST_SetSRID(ST_MakePoint(24.13156, 45.81628), 4326)::geography,
     $5, $6, '2026-11-20T08:00:00Z', $7)`, [id, ana.id, sub, `Sesizarea de test ${id}`, status, photo, due]);
const follow = (id: number, user: Account) => client.query('INSERT INTO follows (sesizare_id, user_id) VALUES ($1, $2)', [id, user.id]);
type Step = { from: string; to: string; reason?: string; photo?: boolean; other?: number };
/** A status change as the triage and merge endpoints write it, and the row for each follower, `ago` ms before `now`. */
async function changed(id: number, step: Step, users: Account[], ago: number): Promise<number> {
  const at = new Date(START - ago);
  const { rows: [c] } = await client.query<{ id: number }>(
    `INSERT INTO status_changes (sesizare_id, from_status, to_status, reason, photo_id, other_id, changed_by, changed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [id, step.from, step.to, step.reason ?? null, step.photo ? photo : null, step.other ?? null, operator.id, at]);
  for (const u of users) await client.query('INSERT INTO notification_events (user_id, change_id, created_at) VALUES ($1, $2, $3)', [u.id, c!.id, at]);
  return c!.id;
}
const unsent = async (user: Account) => Number((await client.query(
  'SELECT count(*) FROM notification_events WHERE user_id = $1 AND sent_at IS NULL', [user.id])).rows[0].count);
const to = (email: string) => sent.filter(m => m.to === email);
const tokenOf = async (user: Account) => (await client.query<{ t: string }>('SELECT unsubscribe_token AS t FROM users WHERE id = $1', [user.id])).rows[0]!.t;

describe('the job: one email 5 minutes after the first change (D-020, D-032)', () => {
  test('a change younger than 5 minutes waits; at 5 minutes the email goes out and the rows are marked sent', async () => {
    await sesizare(501);
    await follow(501, ion);
    await changed(501, { from: 'noua', to: 'confirmata' }, [ion], 4 * MIN + 59 * SEC);
    expect(await job()).toMatchObject({ sent: 0 });
    expect(sent).toHaveLength(0);
    expect(await unsent(ion)).toBe(1);
    now = START + 1 * SEC; // the change is now exactly 5 minutes old
    expect(await job(now)).toMatchObject({ sent: 1 });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe('ion@notif.test');
    expect(await unsent(ion)).toBe(0);
    expect(await job(now + MIN)).toMatchObject({ sent: 0 });
    expect(sent).toHaveLength(1);
  });

  test('the window starts at the first change: a newer change goes in the same email, and a later one in the next', async () => {
    await sesizare(502);
    await sesizare(503);
    await follow(502, ion);
    await follow(503, ion);
    await changed(502, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN); // first change, now 6 minutes old
    await changed(503, { from: 'noua', to: 'confirmata' }, [ion], 1 * MIN); // newer, only 1 minute old: goes with the first
    await job();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toMatch(/^2 noutăți la sesizările pe care le urmărești$/);
    expect(sent[0]!.text).toContain('#502');
    expect(sent[0]!.text).toContain('#503');
    await changed(502, { from: 'confirmata', to: 'in-lucru' }, [ion], 0); // a change after the email: its own window
    await job(START + 4 * MIN);
    expect(sent).toHaveLength(1);
    await job(START + 5 * MIN);
    expect(sent).toHaveLength(2);
    expect(sent[1]!.subject).toBe('Sesizarea #502 e acum în lucru');
  });

  test('each follower gets their own email, with their first name, and only their own changes', async () => {
    await sesizare(504);
    await sesizare(505);
    await follow(504, ana);
    await follow(504, ion);
    await follow(505, ion);
    await changed(504, { from: 'noua', to: 'confirmata' }, [ana, ion], 6 * MIN);
    await changed(505, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN);
    await job();
    expect(sent).toHaveLength(2);
    expect(to('ana@notif.test')[0]!.text).toContain('Salut, Ana!');
    expect(to('ana@notif.test')[0]!.text).not.toContain('#505');
    expect(to('ion@notif.test')[0]!.text).toContain('Salut, Ion!');
    expect(to('ion@notif.test')[0]!.text).toContain('#504');
    expect(to('ion@notif.test')[0]!.text).toContain('#505');
  });

  test('over 10 changes: the email shows the first 10 and "și încă N schimbări", and the subject counts all of them', async () => {
    for (let i = 0; i < 12; i++) {
      await sesizare(510 + i);
      await follow(510 + i, ion);
      await changed(510 + i, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN - i * SEC);
    }
    await job();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toBe('12 noutăți la sesizările pe care le urmărești');
    expect(sent[0]!.text).toContain('#519');
    expect(sent[0]!.text).not.toContain('#520');
    expect(sent[0]!.text).toContain('și încă 2 schimbări');
    expect(sent[0]!.text).toContain(`${APP}/me/reports`);
    expect(sent[0]!.html).toContain('și încă 2 schimbări');
    expect(await unsent(ion)).toBe(0); // the two not shown are sent too: no second email
  });

  test('the email has an HTML and a plain-text version, with the link to the sesizare and the unsubscribe link', async () => {
    await sesizare(520);
    await follow(520, ion);
    await changed(520, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN);
    await job();
    const [m] = sent;
    const link = `${APP}/unsubscribe?t=${await tokenOf(ion)}`;
    expect(m!.text).toContain(`${APP}/issues/520`);
    expect(m!.text).toContain(link);
    expect(m!.html).toContain(`${APP}/issues/520`);
    expect(m!.html).toContain(link);
    expect(await tokenOf(ion)).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  test('the unsubscribe token is one per person, the same in every email (D-019)', async () => {
    await sesizare(521);
    await follow(521, ion);
    await changed(521, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN);
    await job();
    const first = await tokenOf(ion);
    await changed(521, { from: 'confirmata', to: 'in-lucru' }, [ion], 6 * MIN);
    await job();
    expect(sent).toHaveLength(2);
    expect(await tokenOf(ion)).toBe(first);
    expect(sent[1]!.text).toContain(first);
  });

  test('the termen is counted today (D-037); a resolved sesizare has none, and carries the link of its photo', async () => {
    await sesizare(522, 'in-lucru', '2026-11-30'); // Wednesday 25 Nov → 3 working days left: today counts (25, 26, 27); 30 November is a holiday (D-024)
    await sesizare(523, 'rezolvata', '2026-12-02');
    await follow(522, ion);
    await follow(523, ion);
    await changed(522, { from: 'confirmata', to: 'in-lucru' }, [ion], 6 * MIN);
    const photoChange = await changed(523, { from: 'in-lucru', to: 'rezolvata', photo: true }, [ion], 6 * MIN);
    await job();
    const text = sent[0]!.text;
    expect(text).toContain('Mai sunt 3 zile lucrătoare');
    expect(text).not.toMatch(/Termen depășit|Termenul începe/);
    expect(text.match(/zile lucrătoare\./g)).toHaveLength(1); // only #522 has a termen line, #523 (rezolvată) has none
    expect(sent[0]!.html).toContain(`${APP}/api/sesizari/523/status/${photoChange}/photo/thumb`);
  });

  test('a rejection and a reopening carry their reason; a merge points to the primary; an unmerge says it was undone', async () => {
    await sesizare(524);
    await sesizare(525);
    await sesizare(526, 'fuzionata');
    await sesizare(527, 'confirmata', '2026-12-02');
    for (const id of [524, 525, 526, 527]) await follow(id, ion);
    await changed(524, { from: 'noua', to: 'respinsa', reason: 'Nu am găsit problema la adresa indicată.' }, [ion], 6 * MIN);
    await changed(525, { from: 'rezolvata', to: 'confirmata', reason: 'Problema a reapărut la aceeași adresă.' }, [ion], 6 * MIN);
    await changed(526, { from: 'noua', to: 'fuzionata', other: 524 }, [ion], 6 * MIN);
    await changed(527, { from: 'fuzionata', to: 'noua', other: 524 }, [ion], 6 * MIN);
    await job();
    const text = sent[0]!.text;
    expect(text).toContain('Sesizarea #524 a fost respinsă');
    expect(text).toContain('Motivul: Nu am găsit problema la adresa indicată.');
    expect(text).toContain('Sesizarea #525 a fost redeschisă');
    expect(text).toContain('De ce a fost redeschisă: Problema a reapărut la aceeași adresă.');
    expect(text).toContain('Sesizarea #526 a fost unită cu #524');
    expect(text).toContain(`${APP}/issues/524`); // the merge's link goes to the primary
    expect(text).toContain('Sesizarea #527 nu mai e unită cu #524');
  });

  test('the text of a person is escaped in the HTML version', async () => {
    await sesizare(528);
    await client.query('UPDATE sesizari SET title = $2 WHERE id = $1', [528, 'Groapă <script>alert(1)</script> & "gaură"']);
    await follow(528, ion);
    await changed(528, { from: 'noua', to: 'respinsa', reason: '<b>Motiv</b> neadevărat' }, [ion], 6 * MIN);
    await job();
    expect(sent[0]!.html).not.toContain('<script>');
    expect(sent[0]!.html).not.toContain('<b>Motiv</b>');
    expect(sent[0]!.html).toContain('&lt;script&gt;');
    expect(sent[0]!.html).toContain('&amp;');
  });
});

describe('who gets no email (D-019, D-022, D-032)', () => {
  test('a person whose notification emails are off gets none, and their rows are closed, not kept for later', async () => {
    await sesizare(530);
    await follow(530, ion);
    await changed(530, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN);
    await client.query('UPDATE users SET notify = false WHERE id = $1', [ion.id]);
    expect(await job()).toMatchObject({ sent: 0 });
    expect(sent).toHaveLength(0);
    expect(await unsent(ion)).toBe(0);
    await client.query('UPDATE users SET notify = true WHERE id = $1', [ion.id]); // switching back on does not bring the old rows back
    await job(now + MIN);
    expect(sent).toHaveLength(0);
  });

  test('an account that became Operator after it followed gets none', async () => {
    await sesizare(531);
    await follow(531, maria);
    await changed(531, { from: 'noua', to: 'confirmata' }, [maria], 6 * MIN);
    await client.query("UPDATE users SET role = 'operator' WHERE id = $1", [maria.id]);
    await job();
    await client.query("UPDATE users SET role = 'cetatean' WHERE id = $1", [maria.id]);
    expect(sent).toHaveLength(0);
    expect(await unsent(maria)).toBe(0);
  });

  test('the status step and the merge write no row for a follower whose emails are off', async () => {
    await sesizare(532);
    await sesizare(533);
    for (const id of [532, 533]) { await follow(id, ion); await follow(id, maria); }
    await client.query('UPDATE users SET notify = false WHERE id = $1', [maria.id]);
    let res = await app.inject({ method: 'POST', url: '/api/sesizari/532/status', remoteAddress: '10.0.0.1',
      payload: { from: 'noua', to: 'confirmata' }, headers: { cookie: operator.cookie } });
    expect(res.statusCode).toBe(200);
    res = await app.inject({ method: 'POST', url: '/api/sesizari/533/merge', remoteAddress: '10.0.0.1',
      payload: { into: 532 }, headers: { cookie: admin.cookie } });
    expect(res.statusCode).toBe(200);
    const rows = (await client.query<{ user_id: number }>('SELECT user_id FROM notification_events')).rows.map(r => r.user_id);
    expect(rows.filter(u => u === maria.id)).toHaveLength(0);
    expect(rows.filter(u => u === ion.id)).toHaveLength(2); // the status change and the merge
  });
});

describe('failures and a second server', () => {
  test('a message that cannot be sent leaves the rows unsent, and the next run sends them; the other people still get theirs', async () => {
    await sesizare(540);
    await follow(540, ana);
    await follow(540, ion);
    await changed(540, { from: 'noua', to: 'confirmata' }, [ana, ion], 6 * MIN);
    let fail = true;
    const flaky = async (m: MailMessage) => { if (fail && m.to === 'ana@notif.test') throw new Error('smtp down'); sent.push(m); };
    const result = await runNotificationJob({ db, mail: flaky, now: new Date(now), appUrl: APP });
    expect(result).toMatchObject({ sent: 1, failed: 1 });
    expect(to('ion@notif.test')).toHaveLength(1);
    expect(await unsent(ana)).toBe(1);
    fail = false;
    await runNotificationJob({ db, mail: flaky, now: new Date(now + MIN), appUrl: APP });
    expect(to('ana@notif.test')).toHaveLength(1);
    expect(await unsent(ana)).toBe(0);
  });

  test('two runs at once send one email per person, not two', async () => {
    await sesizare(541);
    await follow(541, ion);
    await changed(541, { from: 'noua', to: 'confirmata' }, [ion], 6 * MIN);
    await Promise.all([job(), job()]);
    expect(to('ion@notif.test')).toHaveLength(1);
  });
});

describe('the unsubscribe link (D-019)', () => {
  const token = async (user: Account) => {
    await sesizare(550);
    await follow(550, user);
    await changed(550, { from: 'noua', to: 'confirmata' }, [user], 6 * MIN);
    await job();
    return tokenOf(user);
  };
  const get = (t: string) => app.inject({ method: 'GET', url: `/api/unsubscribe/${t}` });
  const post = (t: string, notify: boolean) => app.inject({ method: 'POST', url: '/api/unsubscribe', payload: { token: t, notify }, remoteAddress: '10.0.0.2' });
  const notify = async (user: Account) => (await client.query<{ notify: boolean }>('SELECT notify FROM users WHERE id = $1', [user.id])).rows[0]!.notify;

  test('opening the link changes nothing: it only says whether the emails are on', async () => {
    const t = await token(ion);
    const res = await get(t);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ notify: true });
    expect(await notify(ion)).toBe(true);
  });

  test('the button stops the emails without a session, and "Repornește" starts them again; the follows stay', async () => {
    const t = await token(ion);
    let res = await post(t, false);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ notify: false });
    expect(await notify(ion)).toBe(false);
    expect((await get(t)).json()).toEqual({ notify: false });
    expect(Number((await client.query('SELECT count(*) FROM follows WHERE user_id = $1', [ion.id])).rows[0].count)).toBe(1);
    res = await post(t, true);
    expect(res.json()).toEqual({ notify: true });
    expect(await notify(ion)).toBe(true);
  });

  test('the link does not expire: still valid a year later, and the same token still works after a stop and a restart', async () => {
    const t = await token(ion);
    now = START + 365 * DAY;
    expect((await get(t)).statusCode).toBe(200);
    expect((await post(t, false)).statusCode).toBe(200);
    expect((await post(t, true)).statusCode).toBe(200);
    expect((await get(t)).statusCode).toBe(200);
  });

  test('a token that does not exist is "Linkul nu e valid": 404 with its code, whether it is well formed or not', async () => {
    await token(ion);
    for (const t of ['a'.repeat(43), 'copiat-incomplet']) {
      let res = await get(t);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ code: 'invalid_link' });
      res = await post(t, false);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ code: 'invalid_link' });
    }
  });

  test('the token of one person never changes the switch of another', async () => {
    const t = await token(ion);
    await post(t, false);
    expect(await notify(ana)).toBe(true);
    expect(await notify(maria)).toBe(true);
  });

  test('a body that is not { token, notify } is a 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/unsubscribe', payload: { token: 'x'.repeat(43) }, remoteAddress: '10.0.0.2' });
    expect(res.statusCode).toBe(400);
  });
});

describe('the cleanup of expired sessions and links (review of PR #8)', () => {
  const count = async (table: string) => Number((await client.query(`SELECT count(*) FROM ${table} WHERE user_id = ANY($1)`,
    [[ana.id, ion.id, maria.id]])).rows[0].count);
  beforeEach(async () => {
    await client.query('DELETE FROM sessions WHERE user_id = ANY($1)', [[ana.id, ion.id, maria.id]]);
    await client.query('DELETE FROM account_tokens WHERE user_id = ANY($1)', [[ana.id, ion.id, maria.id]]);
  });

  test('an expired session is deleted, a live one stays', async () => {
    await createSession(client, ana.id, new Date(START - 31 * DAY), 30 * DAY); // expired yesterday
    await createSession(client, ion.id, new Date(START - 1 * DAY), 30 * DAY);
    await deleteExpired(db, new Date(START));
    expect(await count('sessions')).toBe(1);
    expect((await client.query('SELECT user_id FROM sessions WHERE user_id = ANY($1)', [[ana.id, ion.id]])).rows[0].user_id).toBe(ion.id);
  });

  test('an expired confirmation or reset link is deleted, a live one stays', async () => {
    await issueToken(client as unknown as pg.Pool, ana.id, 'ana@notif.test', 'confirm', new Date(START - 25 * HOUR), 24 * HOUR);
    await issueToken(client as unknown as pg.Pool, ion.id, 'ion@notif.test', 'reset', new Date(START - 2 * HOUR), HOUR);
    await issueToken(client as unknown as pg.Pool, maria.id, 'maria@notif.test', 'reset', new Date(START - 10 * MIN), HOUR);
    await deleteExpired(db, new Date(START));
    expect(await count('account_tokens')).toBe(1);
  });

  test('every run of the job does the cleanup too', async () => {
    await createSession(client, ana.id, new Date(START - 31 * DAY), 30 * DAY);
    await job();
    expect(await count('sessions')).toBe(0);
  });
});
