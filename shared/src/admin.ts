// The Admin screens (Bucata 15): the checks of DS-006 (D-021) that client and server both make, the texts of a name already taken, and the
// shapes of /api/admin. The strings are those of docs/design/mocks/shared.js (slaError, nameError).
import { charLength } from './auth.js';
import type { Role } from './auth.js';
import { SLA_MAX, SLA_MIN } from './workdays.js'; // D-021 (1): 1 to 260 working days, about one year, the top of Primăria's range ("6 luni – 1 an")

/** The longest name of a category or subcategory, in characters (Q-079). */
export const ITEM_NAME_MAX = 100;

export const SLA_MSG = {
  range: `SLA-ul poate fi de cel mult ${SLA_MAX} de zile lucrătoare (cam un an). Scrie un număr între ${SLA_MIN} și ${SLA_MAX}.`,
  integer: `Scrie un număr întreg de zile lucrătoare, între ${SLA_MIN} și ${SLA_MAX} (de ex. 20).`,
  empty: `Scrie SLA-ul: un număr întreg de zile lucrătoare, între ${SLA_MIN} și ${SLA_MAX}.`,
};

/** '' when the SLA (typed text or a number) is valid; otherwise the message to show. Over 260 and under 1 get the same message (owner, 2026-11-29). */
export function slaError(value: unknown): string {
  if (value === undefined) return SLA_MSG.empty;
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) return SLA_MSG.integer;
  } else if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return SLA_MSG.empty;
    if (!/^-?\d+$/.test(t)) return SLA_MSG.integer;
    value = Number(t);
  } else return SLA_MSG.integer;
  const n = value as number;
  return n < SLA_MIN || n > SLA_MAX ? SLA_MSG.range : '';
}

/** Two names are the same when they differ only by case, diacritics or spaces ("salubritate" = "Salubritate"). */
export const nameKey = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** What is saved: the spaces trimmed, a run of them one space. */
export const tidyName = (t: string) => t.trim().replace(/\s+/g, ' ');

/** '' when the name is valid. existing: the names it must differ from (the caller leaves out the item's own name when renaming);
    what: 'categoriei' | 'subcategoriei'; takenMsg(name): the message for a name already used. A NUL cannot be stored: it counts as no name. */
export function nameError(text: unknown, existing: string[], what: 'categoriei' | 'subcategoriei', takenMsg: (existing: string) => string): string {
  const t = typeof text === 'string' && !text.includes('\0') ? text : '';
  if (!nameKey(t)) return `Scrie numele ${what}.`;
  if (charLength(tidyName(t)) > ITEM_NAME_MAX) return `Numele ${what} poate avea cel mult ${ITEM_NAME_MAX} de caractere.`;
  const hit = existing.find(n => nameKey(n) === nameKey(t));
  return hit ? takenMsg(hit) : '';
}

export const takenCategory = (n: string) => `Există deja categoria „${n}”. Alege alt nume sau adaugă o subcategorie la ea.`;
export const takenSubcategory = (category: string) => (n: string) => `Există deja subcategoria „${n.startsWith('Altele - ') ? 'Altele' : n}” în „${category}”. Alege alt nume.`;

/** GET /api/admin/categories: a category with the numbers DS-006 shows. count: every sesizare, merged ones too (they block a delete); open: nouă, confirmată, în lucru. */
export interface AdminSubcategory { id: number; name: string; hidden: boolean; count: number }
export interface AdminCategory { id: number; name: string; slaDays: number; hidden: boolean; count: number; open: number; subcategories: AdminSubcategory[] }

/** GET /api/admin/users: an account of DS-013 (never its password). votes and follows are the rows it made as a Cetățean (D-022). */
export interface AdminUser { id: number; name: string; email: string; role: Role; confirmed: boolean; registeredAt: string; votes: number; follows: number; you: boolean }

/** The `code` of a refused /api/admin request: the client picks the text of its mock. */
export type AdminErrorCode = 'not_signed_in' | 'not_confirmed' | 'not_admin' | 'invalid_sla' | 'invalid_name' | 'name_taken' | 'has_sesizari'
  | 'only_subcategory' | 'own_role' | 'account_unconfirmed' | 'last_admin' | 'generic';
