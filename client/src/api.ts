// The public API (D-038), read with fetch. A view keeps the data it has while a new request runs, so the filters do not
// flash the skeleton; the skeleton shows only before the first answer. The data carries the path it answers, for a view that must
// not show it for another path (DS-003's duplicates).
import { useCallback, useEffect, useState } from 'react';

export type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'notfound' } | { status: 'ok'; data: T; path?: string };

export function useApi<T>(path: string | null): { load: Load<T>; retry: () => void; refresh: () => void } {
  const [load, setLoad] = useState<Load<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (path === null) return;
    const ctl = new AbortController();
    setLoad(prev => (prev.status === 'ok' ? prev : { status: 'loading' }));
    fetch(path, { signal: ctl.signal, headers: { accept: 'application/json' } })
      .then(async res => {
        if (res.status === 404) return setLoad({ status: 'notfound' });
        if (!res.ok) return setLoad({ status: 'error' });
        setLoad({ status: 'ok', data: (await res.json()) as T, path });
      })
      .catch((err: unknown) => { if (!ctl.signal.aborted) { console.error(err); setLoad({ status: 'error' }); } });
    return () => ctl.abort();
  }, [path, attempt]);
  const retry = useCallback(() => { setLoad({ status: 'loading' }); setAttempt(n => n + 1); }, []);
  /** Asks again and keeps the data shown until the answer comes (DS-002 after a refused save, Q-069) */
  const refresh = useCallback(() => setAttempt(n => n + 1), []);
  return { load, retry, refresh };
}

export const thumbUrl = (id: number) => `/api/sesizari/${id}/photo/thumb`;
export const largeUrl = (id: number) => `/api/sesizari/${id}/photo/large`;
