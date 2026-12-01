// The session on the client (Bucata 8): who is signed in (GET /api/auth/me), the calls of /api/auth, where sign-in goes
// back to (PATTERN-004) and the checks made before sending (D-016, D-028: the server checks the same values, and alone the
// list of very common passwords, D-041 (1)).
import { NAME_MAX, NAME_MIN, NAME_RESERVED, PASSWORD_MIN_LENGTH, charLength, firstName, nameReserved, nameValid, type AuthErrorCode, type SessionUser } from '@proiect/shared';
import { useSyncExternalStore } from 'react';

/* ── The session ─────────────────────────────────────────────────────── */
type Session = { status: 'loading' } | { status: 'ready'; user: SessionUser | null };
let session: Session = { status: 'loading' };
let asked = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function setUser(user: SessionUser | null) {
  session = { status: 'ready', user };
  listeners.forEach(fn => fn());
}

/** Asks the server again (after an email confirmation, which may concern the account signed in here). */
export async function refreshSession() {
  const r = await authCall<{ user: SessionUser | null }>('/me', undefined, 'GET');
  if (r.ok) setUser(r.data.user);
}

/** The signed-in account, asked once per page load. A failed answer counts as a vizitator: the public views still work. */
export function useSession(): Session {
  if (!asked) {
    asked = true;
    fetch('/api/auth/me', { headers: { accept: 'application/json' } })
      .then(res => (res.ok ? res.json() : { user: null }))
      .then((body: { user: SessionUser | null }) => setUser(body.user))
      .catch(() => setUser(null));
  }
  return useSyncExternalStore(subscribe, () => session);
}

/* ── Calls ───────────────────────────────────────────────────────────── */
export type Reply<T> = { ok: true; data: T } | { ok: false; status: number; code?: AuthErrorCode; message?: string };

/** A JSON call to /api/auth. A network failure is status 0. */
export async function authCall<T = unknown>(path: string, body?: object, method = 'POST'): Promise<Reply<T>> {
  try {
    const res = await fetch(`/api/auth${path}`, method === 'GET' ? { headers: { accept: 'application/json' } }
      : { method, headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body ?? {}) });
    const data = res.status === 204 ? undefined : await res.json().catch(() => undefined);
    if (res.ok) return { ok: true, data: data as T };
    const err = (data ?? {}) as { code?: AuthErrorCode; message?: string };
    return { ok: false, status: res.status, code: err.code, message: err.message };
  } catch {
    return { ok: false, status: 0 };
  }
}

/* ── Where sign-in goes back to (PATTERN-004) ────────────────────────── */
export type Return = { href: string; label: string; query: string };
const MAP: Return = { href: '/', label: 'Înapoi la hartă', query: '?din=DS-001' };

/** The view ?din= names, among the built ones (DS-001, DS-002 with its id, DS-003, DS-009, DS-010); anything else goes back to the map.
    Never another site: only these fixed paths come out. */
export function returnTo(search: string): Return {
  const p = new URLSearchParams(search);
  const id = p.get('id') ?? '';
  if (p.get('din') === 'DS-002' && /^[1-9][0-9]{0,8}$/.test(id))
    return { href: `/issues/${id}`, label: `Înapoi la sesizarea #${id}`, query: `?din=DS-002&id=${id}` };
  if (p.get('din') === 'DS-009') return { href: '/me/reports', label: 'Înapoi la sesizările mele', query: '?din=DS-009' };
  if (p.get('din') === 'DS-010') return { href: '/me/profile', label: 'Înapoi la contul meu', query: '?din=DS-010' };
  if (p.get('din') === 'DS-003') return { href: '/report', label: 'Înapoi la raportare', query: '?din=DS-003' };
  return MAP;
}

/** The sign-in link of a view, carrying where it was opened from. */
export const loginHref = (din: string, id?: number) => `/auth/login?din=${din}${id ? `&id=${id}` : ''}`;
/** DS-007: "Intră în cont" and "Creează cont" are links (Q-059), keeping ?din. */
export const authHref = (mode: 'login' | 'register', query: string) => `/auth/${mode}${query}`;

/* ── Checks before sending (texts of DS-007 / DS-008) ────────────────── */
export function passwordProblem(password: string): string | null {
  if (!password) return 'Scrie parola.';
  const n = charLength(password);
  return n < PASSWORD_MIN_LENGTH ? `Parola are doar ${n} caractere. Alege una de cel puțin ${PASSWORD_MIN_LENGTH}.` : null;
}
export function nameProblem(name: string): string | null {
  if (!name.trim()) return 'Scrie numele.';
  if (!nameValid(name)) return `Numele trebuie să aibă între ${NAME_MIN} și ${NAME_MAX} de caractere.`;
  return nameReserved(name) ? NAME_RESERVED : null;
}
export const COMMON_PASSWORD = 'Parola asta e foarte des folosită și se ghicește ușor. Alege alta.';
export const PASSWORD_HINT = 'Cel puțin 8 caractere. Nu folosi o parolă foarte des întâlnită, ca „12345678”.';

/* ── The short messages (Q-028, Q-036) ───────────────────────────────── */
export type ToastMessage = { title: string; text?: string };
export const signedInToast = (u: Pick<SessionUser, 'name' | 'confirmed'>): ToastMessage => ({
  title: `Bine ai revenit, ${firstName(u.name)}!`,
  ...(u.confirmed ? {} : { text: 'Confirmă-ți emailul ca să poți raporta, vota și comenta.' }),
});
export const SIGNED_OUT: ToastMessage = { title: 'Ai ieșit din cont.' };
