// DS-002 · the vote, follow and comments without the view (Bucata 10b): the checks before sending a comment (D-028, the mock),
// the calls of PUT / DELETE /api/sesizari/:id/vote and /follow and POST /api/sesizari/:id/comments (D-038, PATTERN-018), and
// where a refusal or a failure shows: the D-006 limit has its own text, everything else is "Nu am putut salva" (Q-065); a
// refusal the mock has no text for also loads the sesizare again, so the page shows its current state (Q-069).
import { TEXT_LIMITS, charLength, type EngagementErrorCode } from '@proiect/shared';

/** Counted as the server counts them: after trimming, with the same limits (D-028). */
export function commentProblem(text: string): 'empty' | 'long' | null {
  const n = charLength(text.trim()); // characters, not UTF-16 units: an emoji is one (D-028)
  if (n < TEXT_LIMITS.comment[0]) return 'empty';
  return n > TEXT_LIMITS.comment[1] ? 'long' : null;
}

/** Under the comment field (the mock, Q-065). */
export const COMMENT_MSG = {
  empty: 'Scrie comentariul înainte să-l trimiți.',
  long: 'Comentariul are peste 1.000 de caractere.',
  limit: 'Poți trimite cel mult 10 comentarii în 10 minute. Încearcă din nou peste câteva minute.',
} as const;

/** In the panel of the action that did not reach the server (Q-065). */
export const NOT_SAVED = { title: 'Nu am putut salva', text: 'Verifică-ți conexiunea la internet și încearcă din nou.' } as const;

export type Reply<T> = { ok: true; data: T } | { ok: false; status: number; code?: EngagementErrorCode };

/** A vote, a follow or a comment. PUT and DELETE go without a body; a comment is JSON (D-038). No network is status 0. */
export async function engage<T>(path: string, method: 'PUT' | 'DELETE' | 'POST', body?: object): Promise<Reply<T>> {
  try {
    const res = await fetch(path, body === undefined ? { method, headers: { accept: 'application/json' } }
      : { method, headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
    const data: unknown = await res.json().catch(() => undefined);
    if (res.ok) return { ok: true, data: data as T };
    const code = (data as { code?: EngagementErrorCode } | undefined)?.code;
    return code ? { ok: false, status: res.status, code } : { ok: false, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

/** What a refused or failed save shows (Q-065), and whether the sesizare is loaded again (Q-069). */
export function refusal(r: { status: number; code?: EngagementErrorCode }): { show: 'limit' | 'notSaved'; reload: boolean } {
  if (r.status === 429 && r.code === 'too_many_requests') return { show: 'limit', reload: false };
  if (r.status === 0 || r.status >= 500) return { show: 'notSaved', reload: false };
  return { show: 'notSaved', reload: true };
}
