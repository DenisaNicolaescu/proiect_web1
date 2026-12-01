// DS-012 without the view (Bucata 12): the calls of the merge and unmerge endpoints (D-038), the preview, and where their refusals
// show: the sesizare merged meanwhile (the mock's "deja unită"), a pair that is no longer a duplicate, anything else "Nu am putut
// unit" with the choices kept (as DS-011). The numbers are the server's (COUNT DISTINCT user_id, D-005); this file only words them.
import { de, plural, type MergeErrorCode, type MergePreview, type SesizareDetail, type UnmergePreview } from '@proiect/shared';

const fmt = (n: number) => n.toLocaleString('ro-RO');

/** "4 + 2 voturi, 1 comun": the sum shown before the unique count (DS-012). */
export function votesCalc(a: number, b: number, common: number): string {
  return `${fmt(a)} + ${plural(b, 'vot', 'voturi')}, ${common === 0 ? 'niciunul comun' : `${fmt(common)} comun${common === 1 ? '' : 'e'}`}`;
}
/** "5 persoane afectate" / "1 persoană afectată" */
export const persoane = (n: number) => (n === 1 ? '1 persoană afectată' : `${fmt(n)} ${de(n)}persoane afectate`);
export const comentarii = (n: number) => (n === 1 ? '1 comentariu' : `${fmt(n)} ${de(n)}comentarii`);
export const urmaritori = (n: number) => (n === 1 ? '1 urmăritor' : `${fmt(n)} ${de(n)}urmăritori`);

/** What a preview read gives: the data, or why there is none. No network is `error`. */
export type Loaded<T> = { kind: 'ok'; data: T } | { kind: 'none' } | { kind: 'conflict'; mergedInto: number | null } | { kind: 'missing' } | { kind: 'error' };

/** GET of a preview: 400 not_duplicates is `none` (the mock's "Gol"), 409 already_merged or not_merged is `conflict`. */
export async function loadPreview<T extends MergePreview | UnmergePreview>(path: string): Promise<Loaded<T>> {
  try {
    const res = await fetch(path, { headers: { accept: 'application/json' } });
    const body: unknown = await res.json().catch(() => undefined);
    if (res.ok) return { kind: 'ok', data: body as T };
    const err = (body ?? {}) as { code?: MergeErrorCode; mergedInto?: number };
    if (res.status === 404) return { kind: 'missing' };
    if (res.status === 400 && err.code === 'not_duplicates') return { kind: 'none' };
    if (res.status === 409) return { kind: 'conflict', mergedInto: err.mergedInto ?? null };
    return { kind: 'error' };
  } catch {
    return { kind: 'error' };
  }
}

export type MergeReply = { ok: true; data: SesizareDetail } | { ok: false; status: number; code?: MergeErrorCode; mergedInto?: number };

/** POST /api/sesizari/:id/merge (:id the secondary) or /unmerge (JSON, D-038). No network is status 0. */
export async function sendMerge(id: number, into: number | null): Promise<MergeReply> {
  try {
    const res = await fetch(`/api/sesizari/${id}/${into === null ? 'unmerge' : 'merge'}`, { method: 'POST',
      // No body, no Content-Type: an empty JSON body is not valid JSON
      headers: into === null ? { accept: 'application/json' } : { 'content-type': 'application/json', accept: 'application/json' },
      ...(into === null ? {} : { body: JSON.stringify({ into }) }) });
    const data: unknown = await res.json().catch(() => undefined);
    if (res.ok) return { ok: true, data: data as SesizareDetail };
    const err = (data ?? {}) as { code?: MergeErrorCode; mergedInto?: number };
    return { ok: false, status: res.status, ...(err.code ? { code: err.code } : {}), ...(err.mergedInto ? { mergedInto: err.mergedInto } : {}) };
  } catch {
    return { ok: false, status: 0 };
  }
}

export type MergeRefusal = { show: 'conflict'; mergedInto: number | null } | { show: 'gone' } | { show: 'error'; reload: boolean };

/** Where a refused or failed step shows: `conflict` (already merged, or an unmerge already done: DS-012's "Eroare: deja unită"),
    `gone` (the pair is no longer a duplicate: the choice is asked again), otherwise "Nu am putut" with the choices kept. */
export function mergeRefusal(r: { status: number; code?: MergeErrorCode; mergedInto?: number }): MergeRefusal {
  if (r.code === 'already_merged') return { show: 'conflict', mergedInto: r.mergedInto ?? null };
  if (r.code === 'not_merged') return { show: 'conflict', mergedInto: null };
  if (r.code === 'not_duplicates' || r.code === 'has_merges') return { show: 'gone' };
  if (r.status === 0 || r.status >= 500) return { show: 'error', reload: false };
  return { show: 'error', reload: true };
}
