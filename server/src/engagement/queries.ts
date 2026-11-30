// The SQL of the vote, follow and comments of DS-002 (Bucata 10), with parameters only (PATTERN-011).
import type { Comment, Status } from '@proiect/shared';
import type pg from 'pg';
import { COMMENT_AUTHOR, toComment, type CommentRow } from '../sesizari/queries.js';

type Db = pg.Pool | pg.ClientBase;

/** The author and status of a sesizare, or null when there is none. */
export async function sesizareState(db: Db, id: number): Promise<{ authorId: number; status: Status } | null> {
  const { rows: [r] } = await db.query<{ authorId: number; status: Status }>(
    'SELECT author_id AS "authorId", status FROM sesizari WHERE id = $1', [id]);
  return r ?? null;
}

/** Votes count Cetățean accounts only (D-022), once each (D-005). */
export async function voteCount(db: Db, id: number): Promise<number> {
  const { rows: [r] } = await db.query<{ n: number }>(
    `SELECT count(DISTINCT v.user_id)::int AS n FROM votes v JOIN users u ON u.id = v.user_id
     WHERE v.sesizare_id = $1 AND u.role = 'cetatean'`, [id]);
  return r!.n;
}

/** Adds or removes the row of (sesizare, account) in `votes` or `follows`; true when something changed. Two requests at once
    cannot make two rows: the primary key and ON CONFLICT DO NOTHING. */
export async function setRow(db: Db, table: 'votes' | 'follows', id: number, userId: number, on: boolean, now: Date): Promise<boolean> {
  const { rowCount } = on
    ? await db.query(`INSERT INTO ${table} (sesizare_id, user_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [id, userId, now])
    : await db.query(`DELETE FROM ${table} WHERE sesizare_id = $1 AND user_id = $2`, [id, userId]);
  return (rowCount ?? 0) > 0;
}

/** Whether the account has its row in `votes` or `follows`. */
export async function hasRow(db: Db, table: 'votes' | 'follows', id: number, userId: number): Promise<boolean> {
  const { rows: [r] } = await db.query<{ on: boolean }>(`SELECT EXISTS (SELECT 1 FROM ${table} WHERE sesizare_id = $1 AND user_id = $2) AS on`, [id, userId]);
  return r!.on;
}

/** The comment, with the name it shows (Q-063, Q-064). */
export async function insertComment(db: Db, c: { sesizareId: number; userId: number; byOperator: boolean; text: string }, now: Date): Promise<Comment> {
  const { rows: [r] } = await db.query<CommentRow>(
    `WITH c AS (INSERT INTO comments (sesizare_id, user_id, by_operator, text, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING *)
     SELECT c.id, ${COMMENT_AUTHOR} AS author, c.by_operator, c.text, c.created_at FROM c JOIN sesizari s ON s.id = c.sesizare_id JOIN users u ON u.id = c.user_id`,
    [c.sesizareId, c.userId, c.byOperator, c.text, now]);
  return toComment(r!);
}
