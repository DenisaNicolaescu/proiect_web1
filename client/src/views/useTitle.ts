// The page title of each view, and noindex for a page that is not found (owner, 2026-11-30; the real 404 comes with Bucata 17).
import { useEffect } from 'react';

export function useTitle(title: string, noindex = false) {
  useEffect(() => { document.title = title; }, [title]);
  useEffect(() => {
    if (!noindex) return;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [noindex]);
}
