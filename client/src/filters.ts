// The DS-001 filters, kept in the URL query so "Înapoi la hartă" brings them back (plan assumption 5). Only known values are
// read: anything else in the URL is dropped, never sent to the server (D-038).
import { AGE_FILTERS, FILTER_STATUSES, type AgeFilter, type FilterStatus, type SesizareList } from '@proiect/shared';
import type { Load } from './api';

export interface Filters { categorie: number | null; status: FilterStatus[]; raportata: AgeFilter }
export const DEFAULT_FILTERS: Filters = { categorie: null, status: [], raportata: 'oricand' };

const isAge = (v: string | null): v is AgeFilter => AGE_FILTERS.some(a => a.value === v);

export function readFilters(search: string): Filters {
  const q = new URLSearchParams(search);
  const cat = q.get('categorie');
  const n = cat !== null && /^[1-9][0-9]{0,8}$/.test(cat) ? Number(cat) : null;
  const chosen = q.getAll('status');
  const raportata = q.get('raportata');
  return {
    categorie: n !== null && n <= 2147483647 ? n : null,
    status: FILTER_STATUSES.filter(s => chosen.includes(s)), // the fixed order, each once
    raportata: isAge(raportata) ? raportata : 'oricand',
  };
}

/** The query of the view's URL and of GET /api/sesizari: "" for the default filters. */
export function writeFilters(f: Filters): string {
  const q = new URLSearchParams();
  if (f.categorie !== null) q.set('categorie', String(f.categorie));
  for (const s of FILTER_STATUSES) if (f.status.includes(s)) q.append('status', s);
  if (f.raportata !== 'oricand') q.set('raportata', f.raportata);
  const text = q.toString();
  return text ? `?${text}` : '';
}
export const apiQuery = writeFilters;

/** The number on the phone's "Filtre" button: one per category, status and interval chosen. */
export const activeCount = (f: Filters) => (f.categorie !== null ? 1 : 0) + f.status.length + (f.raportata !== 'oricand' ? 1 : 0);

export type ListState = 'ok' | 'empty' | 'none' | 'loading' | 'error';
/** What DS-001 shows: "none" ("Nicio sesizare încă", Q-053) when the area has no sesizare and no filter is set; "empty" when the filters find none. */
export function listState(load: Load<SesizareList>, f: Filters): ListState {
  if (load.status === 'loading') return 'loading';
  if (load.status !== 'ok') return 'error';
  if (load.data.items.length) return 'ok';
  return load.data.total === 0 && activeCount(f) === 0 ? 'none' : 'empty';
}
