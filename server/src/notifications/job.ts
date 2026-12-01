// The notification job (D-032): every minute it sends one email (DS-014) to each person whose oldest unsent row of
// `notification_events` is at least 5 minutes old, with every unsent row of that person (D-020), and marks the rows sent. It
// also deletes the sessions and the links that expired (review of PR #8). It runs inside the server: no Redis or queue.
// A person's rows are taken in one transaction with FOR UPDATE SKIP LOCKED, so a second run (or a second server) neither
// sends the same email nor waits; a failed send rolls the transaction back, so the rows stay unsent and the next minute retries.
import { bucharestDay, termen, type Status, type Termen } from '@proiect/shared';
import type pg from 'pg';
import type { Mail } from '../accounts/mail.js';
import { inTransaction, newToken } from '../accounts/queries.js';
import { changeKind, MAX_SHOWN, notificationEmail, type EmailChange } from './email.js';

const MIN = 60_000;
export const GROUP_MS = 5 * MIN; // D-020

export interface JobResult { sent: number; discarded: number; failed: number }
type ChangeRow = { change_id: number; sesizare_id: number; title: string; from_status: Status; to_status: Status; changed_at: Date;
  reason: string | null; photo: boolean; other_id: number | null; status: Status; due_on: string };

/** Deletes the sessions and the confirmation and reset links that have expired: they no longer work (D-041 (2)), the rows only piled up. */
export async function deleteExpired(db: pg.Pool, now: Date): Promise<void> {
  await db.query('DELETE FROM sessions WHERE expires_at <= $1', [now]);
  await db.query('DELETE FROM account_tokens WHERE expires_at <= $1', [now]);
}

export async function runNotificationJob({ db, mail, now, appUrl }: { db: pg.Pool; mail: Mail; now: Date; appUrl: string }): Promise<JobResult> {
  await deleteExpired(db, now);
  const result: JobResult = { sent: 0, discarded: 0, failed: 0 };
  const { rows: due } = await db.query<{ user_id: number }>(
    'SELECT user_id FROM notification_events WHERE sent_at IS NULL GROUP BY user_id HAVING min(created_at) <= $1 ORDER BY min(created_at)',
    [new Date(now.getTime() - GROUP_MS)]);
  for (const { user_id } of due) {
    try {
      const outcome = await inTransaction(db, c => sendTo(c, user_id, mail, now, appUrl));
      if (outcome) result[outcome]++;
    } catch (err) {
      result.failed++;
      console.error(`Emailul de notificare pentru contul ${user_id} nu a plecat:`, (err as Error).message);
    }
  }
  return result;
}

async function sendTo(c: pg.PoolClient, userId: number, mail: Mail, now: Date, appUrl: string): Promise<'sent' | 'discarded' | null> {
  const { rows: events } = await c.query<{ id: number; change_id: number; created_at: Date }>(
    'SELECT id, change_id, created_at FROM notification_events WHERE user_id = $1 AND sent_at IS NULL ORDER BY created_at, id FOR UPDATE SKIP LOCKED', [userId]);
  // Another run took them, or the oldest one is not 5 minutes old (any more)
  if (!events.length || events[0]!.created_at.getTime() > now.getTime() - GROUP_MS) return null;
  const ids = events.map(e => e.id);
  const markSent = () => c.query('UPDATE notification_events SET sent_at = $2 WHERE id = ANY($1)', [ids, now]);

  const { rows: [u] } = await c.query<{ email: string; name: string; role: string; notify: boolean; confirmed: boolean }>(
    'SELECT email, name, role, notify, email_confirmed_at IS NOT NULL AS confirmed FROM users WHERE id = $1', [userId]);
  // Emails off since the change, or an account that is no longer a confirmed Cetățean (D-019, D-022): nothing to send, and the rows
  // are closed, so switching the emails on again does not bring old changes back
  if (!u || !u.notify || u.role !== 'cetatean' || !u.confirmed) { await markSent(); return 'discarded'; }

  const { rows: [t] } = await c.query<{ unsubscribe_token: string }>(
    'UPDATE users SET unsubscribe_token = coalesce(unsubscribe_token, $2) WHERE id = $1 RETURNING unsubscribe_token', [userId, newToken().token]);
  const { rows } = await c.query<ChangeRow>(
    `SELECT c.id AS change_id, c.sesizare_id, s.title, c.from_status, c.to_status, c.changed_at, c.reason, c.photo_id IS NOT NULL AS photo,
            c.other_id, s.status, s.due_on::text AS due_on
     FROM status_changes c JOIN sesizari s ON s.id = c.sesizare_id WHERE c.id = ANY($1) ORDER BY c.changed_at, c.id LIMIT ${MAX_SHOWN}`,
    [events.map(e => e.change_id)]);
  const today = bucharestDay(now);
  const changes: EmailChange[] = rows.map(r => {
    const kind = changeKind(r.from_status, r.to_status);
    // The termen of the sesizare as it is today (D-037); none after a resolution, a rejection or a merge
    const t: Termen = kind === 'unita' ? null : termen(r.status, r.due_on, today);
    return { id: r.sesizare_id, title: r.title, from: r.from_status, to: r.to_status, at: r.changed_at, reason: r.reason,
      changeId: r.change_id, photo: r.photo, otherId: r.other_id, termen: t };
  });
  await mail(notificationEmail({ to: u.email, name: u.name, changes, total: events.length, appUrl, unsubscribeToken: t!.unsubscribe_token }));
  await markSent();
  return 'sent';
}

/** Runs the job every `intervalMs` (a minute, D-032) until the returned function is called; a run never starts while the last one is going. */
export function startNotificationJob({ db, mail, appUrl, intervalMs = MIN }: { db: pg.Pool; mail: Mail; appUrl: string; intervalMs?: number }): () => void {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    runNotificationJob({ db, mail, now: new Date(), appUrl })
      .catch(err => console.error('Jobul de notificări a eșuat:', (err as Error).message))
      .finally(() => { running = false; });
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
