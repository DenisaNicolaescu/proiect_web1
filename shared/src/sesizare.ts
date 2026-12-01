// A sesizare as client and server see it (D-031): the statuses (D-015), the age filter (Q-011), the termen a person sees
// (D-037), the Romanian texts of the mocks (docs/design/mocks/shared.js) and the shapes the public API sends (D-038).
import type { MergedInto } from './merge.js';
import type { StatusChange, TriageInfo } from './triage.js';
import { workingDaysBetween } from './workdays.js';

export const STATUSES = ['noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa', 'fuzionata'] as const;
export type Status = (typeof STATUSES)[number];
/** The five statuses DS-001 filters by: a fuzionată sesizare is hidden from the map and the list (D-005, Q-012). */
export const FILTER_STATUSES = ['noua', 'confirmata', 'in-lucru', 'rezolvata', 'respinsa'] as const;
export type FilterStatus = (typeof FILTER_STATUSES)[number];
export const STATUS_NAMES: Record<Status, string> = {
  'noua': 'Nouă', 'confirmata': 'Confirmată', 'in-lucru': 'În lucru', 'rezolvata': 'Rezolvată', 'respinsa': 'Respinsă', 'fuzionata': 'Fuzionată',
};

/** "Raportată" on DS-001 (Q-011): calendar days in Europe/Bucharest; 3 months as calendar months. */
export const AGE_FILTERS = [
  { value: 'oricand', label: 'Oricând' }, { value: '7z', label: 'Ultimele 7 zile' }, { value: '30z', label: 'Ultimele 30 de zile' },
  { value: '3l', label: 'Ultimele 3 luni' }, { value: 'peste-3l', label: 'Mai vechi de 3 luni' },
] as const;
export type AgeFilter = (typeof AGE_FILTERS)[number]['value'];

export type Termen = { left: number } | { over: number } | null;

const DAY = 864e5;
const dayBefore = (d: string) => new Date(Date.parse(d + 'T00:00:00Z') - DAY).toISOString().slice(0, 10);

/** D-037: the termen shown on `today` (a Bucharest calendar day) for a sesizare due on `dueOn`. Today counts while it is a
    working day, so the due day shows 1; after the termen, late by the working days since, at least 1. */
export function termen(status: Status, dueOn: string, today: string): Termen {
  if (status === 'rezolvata' || status === 'respinsa' || status === 'fuzionata') return null;
  if (today <= dueOn) return { left: workingDaysBetween(dayBefore(today), dueOn) };
  return { over: Math.max(1, workingDaysBetween(dueOn, today)) };
}

const fmt = (n: number) => n.toLocaleString('ro-RO');
/** "de " before a noun from 20 on, and for a round hundred ("20 de voturi") */
export const de = (n: number) => (n % 100 >= 20 || (n > 0 && n % 100 === 0) ? 'de ' : '');
/** "1 vot", "19 voturi", "20 de voturi", "1.248 de voturi" */
export const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${fmt(n)} ${de(n)}${many}`);
export const zile = (n: number) => plural(n, 'zi lucrătoare', 'zile lucrătoare');
export const votesText = (n: number) => (n === 0 ? 'Niciun vot încă' : plural(n, 'vot', 'voturi'));
export const subName = (sub: string) => (sub.startsWith('Altele - ') ? 'Altele' : sub);

/** CONTEXT.md → Termen: what a Vizitator or Cetățean sees. */
export function termenText(t: NonNullable<Termen>): string {
  if ('over' in t) return `Termen depășit cu ${zile(t.over)}`;
  return `Mai ${t.left === 1 ? 'este' : 'sunt'} ${zile(t.left)}`;
}

/** How long ago a sesizare was reported, in calendar days (plan assumption 1): azi, ieri, up to 30 days, then months, then years. */
export function ageText(reportedDay: string, today: string): string {
  const days = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(reportedDay + 'T00:00:00Z')) / DAY);
  if (days <= 0) return 'azi';
  if (days === 1) return 'ieri';
  if (days <= 30) return `acum ${plural(days, 'zi', 'zile')}`;
  if (days < 365) return `acum ${plural(Math.floor(days / 30), 'lună', 'luni')}`;
  return `acum ${plural(Math.floor(days / 365), 'an', 'ani')}`;
}

/** One card, pin and preview of DS-001 (GET /api/sesizari). */
export interface SesizareListItem {
  id: number; title: string; status: Status; category: string; subcategory: string; street: string;
  lat: number; lon: number; reportedAt: string; termen: Termen; votes: number;
}
export interface SesizareList { total: number; items: SesizareListItem[] }
/** A comment on DS-002, text only (Q-004). author: the name, "Operator" (Q-064) or "Cetățean anonim" (Q-063); never an email.
    byOperator: written by an Operator or Admin; the only sign of staff, never the author string (D-043 (a)). */
export interface Comment { id: number; author: string; byOperator: boolean; text: string; createdAt: string;
  /** written on a sesizare merged into this one: its id, for "din #N" (D-005) */
  from?: number }
/** What the signed-in account has done on a sesizare; null for a Vizitator. author: it reported it (Q-016). */
export interface Viewer { voted: boolean; following: boolean; author: boolean }
/** DS-002 (GET /api/sesizari/:id): author is null when the sesizare was reported anonymously (Q-018). */
export interface SesizareDetail extends SesizareListItem {
  description: string; reper: string | null; author: string | null;
  /** the size of the large photo, for <img>; null for a photo stored before Bucata 9 (D-042 (9)) */
  photoWidth: number | null; photoHeight: number | null;
  /** every comment, oldest first (Q-066) */
  comments: Comment[];
  viewer: Viewer | null;
  /** every status change, oldest first (Bucata 11) */
  history: StatusChange[];
  /** when the current status began: the last change, or the report */
  statusSince: string;
  /** only for an Operator or Admin, otherwise null */
  triage: TriageInfo | null;
  /** the sesizare this one was merged into (status fuzionată), otherwise null (Bucata 12) */
  mergedInto: number | null;
  /** the sesizări merged into this one now, oldest first; their photos show as "Din #N" (D-005) */
  merges: MergedInto[];
}
/** A row of DS-009 (GET /api/me/sesizari, Bucata 14): a list item with `mine` (the account reported it; a followed sesizare of another
    account is not), what only its author sees (Q-018: `anonymous`, always false when not `mine`) and the sesizare it was merged into
    (D-005), for "Unită cu #N". */
export interface MyListItem extends SesizareListItem { mine: boolean; anonymous: boolean; mergedInto: number | null }
/** DS-009: the two tabs, each newest first by report date (Q-032). A Cetățean follows what they report (Q-016), so `following` holds `reported` too. */
export interface MySesizari { reported: MyListItem[]; following: MyListItem[] }
/** The answers of PUT / DELETE /api/sesizari/:id/vote and /follow (Bucata 10) */
export interface VoteResult { votes: number; voted: boolean }
export interface FollowResult { following: boolean }
export interface Category { id: number; name: string; slaDays: number }
