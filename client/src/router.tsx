// A router for the two views of Bucata 6 (registry routes / and /issues/:id): the History API and one hook, no dependency.
import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';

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

/** Goes to `href` in the app. `state.back` is where "Înapoi la hartă" leads (the map with its filters); replace keeps no history entry. */
export function navigate(href: string, { replace = false, back }: { replace?: boolean; back?: string } = {}) {
  const state = back ? { back } : null;
  if (replace) history.replaceState(state, '', href); else history.pushState(state, '', href);
  if (!replace) window.scrollTo(0, 0);
  listeners.forEach(fn => fn());
}

export function useLocation(): { pathname: string; search: string } {
  const path = useSyncExternalStore(subscribe, snapshot);
  const q = path.indexOf('?');
  return q < 0 ? { pathname: path, search: '' } : { pathname: path.slice(0, q), search: path.slice(q) };
}

/** A link inside the app: a plain <a>, so a new tab and the keyboard work as usual. */
export function Link({ href, back, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; back?: string }) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target) return;
    e.preventDefault();
    navigate(href, { back });
  };
  return <a href={href} onClick={click} {...rest} />;
}
