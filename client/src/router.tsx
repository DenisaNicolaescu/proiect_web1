// A router for the views (registry routes: / and /issues/:id, Bucata 6; /auth/*, Bucata 8): the History API and one hook, no dependency.
import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import type { ToastMessage } from './auth';

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => { listeners.delete(fn); window.removeEventListener('popstate', fn); };
};
const snapshot = () => location.pathname + location.search;

/** The id of /issues/:id, decoded; '' for a malformed escape such as %E0, which is no sesizare (Q-052); null for any other path. */
export function issueParam(pathname: string): string | null {
  const m = /^\/issues\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  try { return decodeURIComponent(m[1]!); } catch { return ''; }
}

/** The id of /issues/:id/status (DS-011, Q-073), decoded as issueParam's; null for any other path. */
export function statusParam(pathname: string): string | null {
  const m = /^\/issues\/([^/]+)\/status\/?$/.exec(pathname);
  if (!m) return null;
  try { return decodeURIComponent(m[1]!); } catch { return ''; }
}

/** DS-012 (Bucata 12): /issues/:id/merge?cu=N (merge; :id is one of the pair) or /issues/:id/unmerge (:id is the secondary), id decoded as
    issueParam's; null for any other path. */
export function mergeParam(pathname: string): { id: string; kind: 'merge' | 'unmerge' } | null {
  const m = /^\/issues\/([^/]+)\/(merge|unmerge)\/?$/.exec(pathname);
  if (!m) return null;
  try { return { id: decodeURIComponent(m[1]!), kind: m[2] as 'merge' | 'unmerge' }; } catch { return { id: '', kind: m[2] as 'merge' | 'unmerge' }; }
}

/** Goes to `href` in the app. `state.back` is where "Înapoi la hartă" leads (the map with its filters); `state.toast` is a short
    message the next view shows once (Bucata 8: "Bine ai revenit", "Ai ieșit din cont."); replace keeps no history entry. */
export function navigate(href: string, { replace = false, back, toast }: { replace?: boolean; back?: string; toast?: ToastMessage } = {}) {
  const state = back || toast ? { ...(back ? { back } : {}), ...(toast ? { toast } : {}) } : null;
  if (replace) history.replaceState(state, '', href); else history.pushState(state, '', href);
  if (!replace) window.scrollTo(0, 0);
  listeners.forEach(fn => fn());
}

/** `search` without `key`: a link of an email that has been used leaves the address, so Reload does not use it again (Q-057). */
export function withoutParam(search: string, key: string): string {
  const p = new URLSearchParams(search);
  p.delete(key);
  const rest = p.toString();
  return rest ? `?${rest}` : '';
}

/** history.state, kept in step with navigate and replaceHistoryState (the short message of Toast lives there). */
export const useHistoryState = <T,>() => useSyncExternalStore(subscribe, () => history.state as T | null);
export function replaceHistoryState(state: unknown) {
  history.replaceState(state, '');
  listeners.forEach(fn => fn());
}

export function useLocation(): { pathname: string; search: string } {
  const path = useSyncExternalStore(subscribe, snapshot);
  const q = path.indexOf('?');
  return q < 0 ? { pathname: path, search: '' } : { pathname: path.slice(0, q), search: path.slice(q) };
}

/** A link inside the app: a plain <a>, so a new tab and the keyboard work as usual. `replace` keeps no history entry. */
export function Link({ href, back, replace, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; back?: string; replace?: boolean }) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target) return;
    e.preventDefault();
    navigate(href, { back, replace });
  };
  return <a href={href} onClick={click} {...rest} />;
}
