// DS-009 without the view (Bucata 14): the tab kept in the URL (`?fila=urmarite`, as the mock), the call it asks and the words of its counts.
import { de, type MyListItem } from '@proiect/shared';

export type Tab = 'raportate' | 'urmarite';
export const TABS: readonly Tab[] = ['raportate', 'urmarite'];

/** GET /api/me/sesizari: the two lists in one answer (Q-032: newest first, ordered by the server). */
export const MINE_API = '/api/me/sesizari';

/** Only `?fila=urmarite` opens "Urmărite"; anything else is "Raportate de mine". */
export const readTab = (search: string): Tab => (new URLSearchParams(search).get('fila') === 'urmarite' ? 'urmarite' : 'raportate');
/** The query of a tab: none for the first, so its URL stays /me/reports. */
export const tabQuery = (tab: Tab) => (tab === 'urmarite' ? '?fila=urmarite' : '');
/** The other tab, for the arrow keys (WAI-ARIA tabs, as the mock). */
export const otherTab = (tab: Tab): Tab => (tab === 'raportate' ? 'urmarite' : 'raportate');

const fmt = (n: number) => n.toLocaleString('ro-RO');
export const persoane = (n: number) => (n === 1 ? '1 persoană afectată' : `${fmt(n)} ${de(n)}persoane afectate`);
export const count = fmt;

/** The merge link of a row: "Unită cu #14: vezi sesizarea principală" (D-005); null for a sesizare that was not merged. */
export const mergedLink = (i: Pick<MyListItem, 'mergedInto'>) => (i.mergedInto === null ? null
  : { href: `/issues/${i.mergedInto}`, text: `Unită cu #${i.mergedInto}: vezi sesizarea principală` });

/** The tags of a row (Q-018, Q-083): "Raportată anonim" only on the account's own anonymous report, "Raportată de tine" only, in
    "Urmărite", on what it reported; a sesizare it just follows has neither. */
export const rowTags = (i: Pick<MyListItem, 'mine' | 'anonymous'>, tab: Tab) => ({ anonymous: i.mine && i.anonymous, own: tab === 'urmarite' && i.mine });

/** `aria-controls` of a tab: the panel exists only once the lists are drawn, not while they load. */
export const tabControls = (panel: boolean) => (panel ? 'panel' : undefined);
