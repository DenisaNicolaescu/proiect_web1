// The SQL of the Admin screens (Bucata 15): DS-006 categories and SLAs (D-021) and DS-013 accounts and roles (D-022). Every write that
// checks a name or a count runs in one transaction under a lock, so two Admins at once cannot make the same name twice or demote each
// other into an app without an Admin.
import { ITEM_NAME_MAX, charLength, nameKey, takenCategory, takenSubcategory, tidyName, type AdminCategory, type AdminSubcategory, type AdminUser, type Role }
  from '@proiect/shared';
import type pg from 'pg';

type Db = pg.Pool | pg.PoolClient;

/** Why a change was refused; the route turns it into a status and a `code`. */
export type Refusal = { refused: 'missing' } | { refused: 'invalid_name'; message: string } | { refused: 'name_taken'; message: string; existing: string }
  | { refused: 'has_sesizari' } | { refused: 'only_subcategory' } | { refused: 'own_role' } | { refused: 'account_unconfirmed' } | { refused: 'last_admin' };

const OPEN = "('noua', 'confirmata', 'in-lucru')";

/** The categories by SLA, then id (Q-046), each with its subcategories by id and the numbers of DS-006. */
export async function listAdminCategories(db: Db, only?: number): Promise<AdminCategory[]> {
  const { rows } = await db.query<AdminCategory & { subs: AdminSubcategory[] }>(
    `SELECT c.id, c.name, c.sla_days AS "slaDays", c.hidden,
       COALESCE(SUM(sub.count), 0)::int AS count, COALESCE(SUM(sub.open), 0)::int AS open,
       COALESCE(json_agg(json_build_object('id', sub.id, 'name', sub.name, 'hidden', sub.hidden, 'count', sub.count) ORDER BY sub.id)
         FILTER (WHERE sub.id IS NOT NULL), '[]') AS subcategories
     FROM categories c
     LEFT JOIN (SELECT sc.id, sc.category_id, sc.name, sc.hidden, count(s.id)::int AS count, (count(s.id) FILTER (WHERE s.status IN ${OPEN}))::int AS open
                FROM subcategories sc LEFT JOIN sesizari s ON s.subcategory_id = sc.id GROUP BY sc.id) sub ON sub.category_id = c.id
     WHERE $1::int IS NULL OR c.id = $1
     GROUP BY c.id ORDER BY c.sla_days, c.id`, [only ?? null]);
  return rows;
}

const oneCategory = async (db: Db, id: number) => (await listAdminCategories(db, id))[0] as AdminCategory;

/** The name checks of a category or subcategory against the names it must differ from. */
function checkName(text: string, existing: string[], what: 'categoriei' | 'subcategoriei', taken: (n: string) => string): Refusal | null {
  const name = tidyName(text);
  if (!name || text.includes('\0') || charLength(name) > ITEM_NAME_MAX)
    return { refused: 'invalid_name', message: !name || text.includes('\0') ? `Scrie numele ${what}.` : `Numele ${what} poate avea cel mult ${ITEM_NAME_MAX} de caractere.` };
  const hit = existing.find(n => nameKey(n) === nameKey(name));
  return hit ? { refused: 'name_taken', message: taken(hit), existing: hit } : null;
}

// Two Admins adding the same name at once: the category names are checked under this lock, which the transaction releases
const lockCategories = (c: pg.PoolClient) => c.query('LOCK TABLE categories IN SHARE ROW EXCLUSIVE MODE');
const categoryNames = async (c: Db, except: number | null) => (await c.query<{ name: string }>('SELECT name FROM categories WHERE id IS DISTINCT FROM $1', [except])).rows.map(r => r.name);

export async function addCategory(c: pg.PoolClient, v: { name: string; slaDays: number; subcategory: string }): Promise<AdminCategory | Refusal> {
  await lockCategories(c);
  const bad = checkName(v.name, await categoryNames(c, null), 'categoriei', takenCategory) ?? checkName(v.subcategory, [], 'subcategoriei', () => '');
  if (bad) return bad;
  const { rows: [row] } = await c.query<{ id: number }>('INSERT INTO categories (name, sla_days) VALUES ($1, $2) RETURNING id', [tidyName(v.name), v.slaDays]);
  await c.query('INSERT INTO subcategories (category_id, name) VALUES ($1, $2)', [row!.id, tidyName(v.subcategory)]);
  return oneCategory(c, row!.id);
}

/** A change of a category: any of the SLA (D-021 (1), (2): only `categories.sla_days` changes, the termen of the sesizări is stored), the name, hidden. */
export async function changeCategory(c: pg.PoolClient, id: number, v: { slaDays?: number; name?: string; hidden?: boolean }): Promise<AdminCategory | Refusal> {
  await lockCategories(c);
  const { rows: [cur] } = await c.query('SELECT 1 FROM categories WHERE id = $1 FOR UPDATE', [id]);
  if (!cur) return { refused: 'missing' };
  if (v.name !== undefined) {
    const bad = checkName(v.name, await categoryNames(c, id), 'categoriei', takenCategory);
    if (bad) return bad;
  }
  await c.query('UPDATE categories SET sla_days = COALESCE($2, sla_days), name = COALESCE($3, name), hidden = COALESCE($4, hidden) WHERE id = $1',
    [id, v.slaDays ?? null, v.name === undefined ? null : tidyName(v.name), v.hidden ?? null]);
  return oneCategory(c, id);
}

/** D-021 (3): a category with sesizări, merged ones included, is never deleted; one without goes with its subcategories. */
export async function deleteCategory(c: pg.PoolClient, id: number): Promise<true | Refusal> {
  const { rows: [cur] } = await c.query('SELECT 1 FROM categories WHERE id = $1 FOR UPDATE', [id]);
  if (!cur) return { refused: 'missing' };
  // The subcategory rows are locked too, so a report that arrives meanwhile (its FK takes a shared lock) waits and finds the category gone
  await c.query('SELECT 1 FROM subcategories WHERE category_id = $1 FOR UPDATE', [id]);
  const { rows: [used] } = await c.query('SELECT 1 FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id WHERE sc.category_id = $1 LIMIT 1', [id]);
  if (used) return { refused: 'has_sesizari' };
  await c.query('DELETE FROM subcategories WHERE category_id = $1', [id]);
  await c.query('DELETE FROM categories WHERE id = $1', [id]);
  return true;
}

const oneSub = async (db: Db, id: number) => (await listAdminCategories(db)).flatMap(x => x.subcategories).find(s => s.id === id) as AdminSubcategory;

export async function addSubcategory(c: pg.PoolClient, categoryId: number, text: string): Promise<AdminSubcategory | Refusal> {
  const { rows: [cat] } = await c.query<{ name: string }>('SELECT name FROM categories WHERE id = $1 FOR UPDATE', [categoryId]);
  if (!cat) return { refused: 'missing' };
  const names = (await c.query<{ name: string }>('SELECT name FROM subcategories WHERE category_id = $1', [categoryId])).rows.map(r => r.name);
  const bad = checkName(text, names, 'subcategoriei', takenSubcategory(cat.name));
  if (bad) return bad;
  const { rows: [row] } = await c.query<{ id: number }>('INSERT INTO subcategories (category_id, name) VALUES ($1, $2) RETURNING id', [categoryId, tidyName(text)]);
  return oneSub(c, row!.id);
}

export async function changeSubcategory(c: pg.PoolClient, id: number, v: { name?: string; hidden?: boolean }): Promise<AdminSubcategory | Refusal> {
  const { rows: [cur] } = await c.query<{ category_id: number; category: string }>(
    'SELECT sc.category_id, c.name AS category FROM subcategories sc JOIN categories c ON c.id = sc.category_id WHERE sc.id = $1 FOR UPDATE OF sc', [id]);
  if (!cur) return { refused: 'missing' };
  if (v.name !== undefined) {
    await c.query('SELECT 1 FROM categories WHERE id = $1 FOR UPDATE', [cur.category_id]); // one rename or add per category at a time
    const names = (await c.query<{ name: string }>('SELECT name FROM subcategories WHERE category_id = $1 AND id <> $2', [cur.category_id, id])).rows.map(r => r.name);
    const bad = checkName(v.name, names, 'subcategoriei', takenSubcategory(cur.category));
    if (bad) return bad;
  }
  await c.query('UPDATE subcategories SET name = COALESCE($2, name), hidden = COALESCE($3, hidden) WHERE id = $1', [id, v.name === undefined ? null : tidyName(v.name), v.hidden ?? null]);
  return oneSub(c, id);
}

/** D-021 (3): not with sesizări, and not the only subcategory of its category (D-014: every sesizare has one). */
export async function deleteSubcategory(c: pg.PoolClient, id: number): Promise<true | Refusal> {
  const { rows: [cur] } = await c.query<{ category_id: number }>('SELECT category_id FROM subcategories WHERE id = $1 FOR UPDATE', [id]);
  if (!cur) return { refused: 'missing' };
  await c.query('SELECT 1 FROM categories WHERE id = $1 FOR UPDATE', [cur.category_id]); // two deletes in one category wait for each other
  const { rows: [used] } = await c.query('SELECT 1 FROM sesizari WHERE subcategory_id = $1 LIMIT 1', [id]);
  if (used) return { refused: 'has_sesizari' };
  const { rows: [others] } = await c.query<{ n: number }>('SELECT count(*)::int AS n FROM subcategories WHERE category_id = $1 AND id <> $2', [cur.category_id, id]);
  if (!others!.n) return { refused: 'only_subcategory' };
  await c.query('DELETE FROM subcategories WHERE id = $1', [id]);
  return true;
}

/* ── DS-013 ───────────────────────────────────────────────────────────── */

const USER = `SELECT u.id, u.name, u.email, u.role, u.email_confirmed_at IS NOT NULL AS confirmed, to_char(u.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registeredAt",
    (SELECT count(*)::int FROM votes v WHERE v.user_id = u.id) AS votes, (SELECT count(*)::int FROM follows f WHERE f.user_id = u.id) AS follows,
    u.id = $1 AS you FROM users u`;

/** Every account, the newest registration first (Q-042). `you` is the Admin who asks. */
export async function listUsers(db: Db, adminId: number): Promise<AdminUser[]> {
  return (await db.query<AdminUser>(`${USER} ORDER BY u.created_at DESC, u.id DESC`, [adminId])).rows;
}

/** D-021 (4): not your own role, only a confirmed account, never the last Admin. The Admin rows are locked, so two demotions at once
    see each other. */
export async function setRole(c: pg.PoolClient, adminId: number, id: number, role: Role): Promise<AdminUser | Refusal> {
  if (id === adminId) return { refused: 'own_role' };
  await c.query("SELECT 1 FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE");
  const { rows: [target] } = await c.query<{ role: Role; confirmed: boolean }>(
    'SELECT role, email_confirmed_at IS NOT NULL AS confirmed FROM users WHERE id = $1 FOR UPDATE', [id]);
  if (!target) return { refused: 'missing' };
  if (target.role !== role) {
    if (!target.confirmed) return { refused: 'account_unconfirmed' };
    if (target.role === 'admin') {
      const { rows: [n] } = await c.query<{ n: number }>("SELECT count(*)::int AS n FROM users WHERE role = 'admin'");
      if (n!.n <= 1) return { refused: 'last_admin' };
    }
    await c.query('UPDATE users SET role = $2 WHERE id = $1', [id, role]);
  }
  return (await c.query<AdminUser>(`${USER} WHERE u.id = $2`, [adminId, id])).rows[0]!;
}
