// The page title of each view, and noindex for a page that is not found, /auth/* and /report (Q-058), and the triage pages (Bucata 11b) (owner, 2026-11-30; the real 404 comes with Bucata 17).
import { useEffect } from 'react';

// The neighbourhood stays in the map's title, as in index.html (review of PR #6)
export const MAP_TITLE = 'Harta sesizărilor · Cartierul Tineretului';
/** DS-003 */
export const REPORT_TITLE = 'Raportează o problemă · Harta sesizărilor';
/** DS-003 after "Trimite" (review of PR #10) */
export const sentTitle = (id: number) => `Sesizarea #${id} a fost trimisă · Harta sesizărilor`;
/** DS-002: the sesizare's own title once it is loaded, so its tabs and links tell apart */
export const detailTitle = (id: string, title?: string) => `${title ? `${title} · ` : ''}Sesizarea #${id} · Harta sesizărilor`;

/** DS-004 (Bucata 11b) */
export const TRIAGE_TITLE = 'Coada de triaj · Harta sesizărilor';
/** DS-011 (Bucata 11b) */
export const statusTitle = (id: string) => `Schimbă statusul · Sesizarea #${id} · Harta sesizărilor`;
/** DS-012 (Bucata 12) */
export const mergeTitle = (id: string, unmerge: boolean) => `${unmerge ? 'Anulează unirea' : 'Unește sesizările'} · Sesizarea #${id} · Harta sesizărilor`;

/** DS-005 (Bucata 16) */
export const STATISTICS_TITLE = 'Statistici publice · Harta sesizărilor';

/** DS-006 and DS-013 (Bucata 15) */
export const ADMIN_CATEGORIES_TITLE = 'Categorii și SLA · Administrare · Harta sesizărilor';
export const ADMIN_USERS_TITLE = 'Utilizatori și roluri · Administrare · Harta sesizărilor';

/** DS-009 (Bucata 14) */
export const MINE_TITLE = 'Sesizările mele · Harta sesizărilor';

/** DS-010 (Bucata 14): the profile and the unsubscribe page */
export const PROFILE_TITLE = 'Contul meu · Harta sesizărilor';
export const UNSUBSCRIBE_TITLE = 'Emailurile de notificare · Harta sesizărilor';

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
