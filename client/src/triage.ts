// DS-004 and DS-011 without the views (Bucata 11b): the queue's filters, kept in the URL so the dialog and DS-002 bring them back
// (Q-025); the search, which runs here on the loaded list (Q-074); the checks of the reason before sending (D-015, D-028); the
// call of POST /api/sesizari/:id/status (D-038) and where its refusals show: the status changed meanwhile (Q-072), the reason or
// the photo under their field (Q-062), anything else "Nu am putut salva statusul", with the sesizare asked again when the mock
// has no text for it (as Q-069 on DS-002).
import { FILTER_STATUSES, TEXT_LIMITS, charLength, type FilterStatus, type SesizareDetail, type SesizareListItem, type Status,
  type StatusChangeRequest, type TriageErrorCode } from '@proiect/shared';
import { streets } from './report';

/** The default of the queue: the open statuses (Q-025). */
export const OPEN_STATUSES: FilterStatus[] = ['noua', 'confirmata', 'in-lucru'];

export interface QueueFilters { status: FilterStatus[]; categorie: number | null; strada: string | null; q: string }

/** Only known values are read: anything else in the URL is dropped, never sent to the server (D-038). No `status` is the default;
    `status=` alone keeps every status unchecked. */
export function readQueue(search: string): QueueFilters {
  const p = new URLSearchParams(search);
  const chosen = p.getAll('status');
  const cat = p.get('categorie');
  const n = cat !== null && /^[1-9][0-9]{0,8}$/.test(cat) ? Number(cat) : null;
  const strada = p.get('strada');
  return {
    status: p.has('status') ? FILTER_STATUSES.filter(s => chosen.includes(s)) : [...OPEN_STATUSES],
    categorie: n !== null && n <= 2147483647 ? n : null,
    strada: strada !== null && streets.names.includes(strada) ? strada : null,
    q: p.get('q') ?? '',
  };
}

const isOpenOnly = (s: FilterStatus[]) => s.length === OPEN_STATUSES.length && OPEN_STATUSES.every(x => s.includes(x));

function query(f: QueueFilters, withSearch: boolean): string {
  const p = new URLSearchParams();
  if (!isOpenOnly(f.status)) {
    if (!f.status.length) p.append('status', '');
    for (const s of FILTER_STATUSES) if (f.status.includes(s)) p.append('status', s);
  }
  if (f.categorie !== null) p.set('categorie', String(f.categorie));
  if (f.strada !== null) p.set('strada', f.strada);
  if (withSearch && f.q) p.set('q', f.q);
  const text = p.toString();
  return text ? `?${text}` : '';
}

/** The query of the view's URL: "" for the default queue. */
export const writeQueue = (f: QueueFilters) => query(f, true);
/** GET /api/triage for the filters; null when every status is unchecked (nothing to ask). The search stays in the client (Q-074). */
export const queueApiPath = (f: QueueFilters) => (f.status.length ? `/api/triage${query(f, false)}` : null);
/** Whether "Șterge filtrele" is offered. */
export const queueActive = (f: QueueFilters) => !isOpenOnly(f.status) || f.categorie !== null || f.strada !== null || f.q.trim() !== '';

const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Q-074: "#14" or "14" finds the id; any other text the title, without diacritics and case. */
export function searchMatches(i: Pick<SesizareListItem, 'id' | 'title'>, q: string): boolean {
  const text = q.trim();
  if (!text) return true;
  const id = text.replace(/^#/, '');
  if (/^\d+$/.test(id)) return i.id === Number(id);
  return fold(i.title).includes(fold(text));
}

/** D-015, D-028: a reason to reject or reopen, 5–500 characters after trimming, counted as the server counts them. */
export function reasonProblem(text: string): 'empty' | 'short' | 'long' | null {
  const t = text.trim();
  if (!t) return 'empty';
  const n = charLength(t);
  if (n < TEXT_LIMITS.reason[0]) return 'short';
  return n > TEXT_LIMITS.reason[1] ? 'long' : null;
}

/** Under the reason field (the DS-011 mock). */
export const REASON_MSG = {
  empty: (reopening: boolean) => `Scrie motivul ${reopening ? 'redeschiderii' : 'respingerii'}: apare în cronologia sesizării, ca vecinii să știe de ce.`,
  short: `Motivul are cel puțin ${TEXT_LIMITS.reason[0]} caractere.`,
  long: `Motivul are peste ${TEXT_LIMITS.reason[1]} de caractere.`,
} as const;

export type ChangeReply = { ok: true; data: SesizareDetail }
  | { ok: false; status: number; code?: TriageErrorCode; message?: string; current?: Status };

/** POST /api/sesizari/:id/status (JSON, D-038); a 409 stale_status carries the status the sesizare has now. No network is status 0. */
export async function sendChange(id: number, body: StatusChangeRequest): Promise<ChangeReply> {
  try {
    const res = await fetch(`/api/sesizari/${id}/status`, { method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
    const data: unknown = await res.json().catch(() => undefined);
    if (res.ok) return { ok: true, data: data as SesizareDetail };
    const err = (data ?? {}) as { code?: TriageErrorCode; message?: string; status?: Status };
    return { ok: false, status: res.status, ...(err.code ? { code: err.code } : {}), ...(err.message ? { message: err.message } : {}),
      ...(err.status ? { current: err.status } : {}) };
  } catch {
    return { ok: false, status: 0 };
  }
}

export type ChangeRefusal = { show: 'stale'; current: Status } | { show: 'reason' } | { show: 'photo' } | { show: 'upload'; message?: string }
  | { show: 'error'; reload: boolean };

/** Where a refused or failed change shows. */
export function changeRefusal(r: { status: number; code?: TriageErrorCode; message?: string; current?: Status }): ChangeRefusal {
  if (r.status === 409 && r.code === 'stale_status' && r.current) return { show: 'stale', current: r.current };
  if (r.code === 'invalid_reason') return { show: 'reason' };
  if (r.code === 'photo_required') return { show: 'photo' };
  if (r.code === 'upload_invalid') return r.message ? { show: 'upload', message: r.message } : { show: 'upload' };
  if (r.status === 0 || r.status >= 500) return { show: 'error', reload: false };
  return { show: 'error', reload: true };
}
