// DS-006 and DS-013 without the views (Bucata 15): the call of /api/admin, where a refusal shows, the list's filter and search (Q-042),
// and the texts of the role dialog (D-022), which the mock writes in DS-013.html.
import { de, type AdminErrorCode, type AdminUser, type Role } from '@proiect/shared';

export type AdminReply<T> = { ok: true; data: T } | { ok: false; status: number; code?: AdminErrorCode; message?: string; existing?: string };

/** A JSON call to /api/admin; `path` starts after it. A refusal or a network failure (status 0) is a result, never a throw. */
export async function adminCall<T = unknown>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: object): Promise<AdminReply<T>> {
  try {
    const res = await fetch(`/api/admin${path}`, { method, headers: body ? { 'content-type': 'application/json', accept: 'application/json' } : { accept: 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = res.status === 204 ? undefined : await res.json().catch(() => undefined);
    if (res.ok) return { ok: true, data: data as T };
    const err = (data ?? {}) as { code?: AdminErrorCode; message?: string; existing?: string };
    return { ok: false, status: res.status, ...(err.code ? { code: err.code } : {}), ...(err.message ? { message: err.message } : {}),
      ...(err.existing ? { existing: err.existing } : {}) };
  } catch {
    return { ok: false, status: 0 };
  }
}

type Failed = { ok: false; status: number; code?: AdminErrorCode };

/** The text of a refused role change (DS-013): the dialog stays open and says why. */
export function roleRefusal(r: Failed): string {
  if (r.code === 'last_admin') return 'Contul e singurul admin: aplicația are nevoie de cel puțin unul. Numește întâi alt admin.';
  if (r.code === 'own_role') return 'Nu îți poți schimba propriul rol.';
  if (r.code === 'account_unconfirmed') return 'Contul trebuie să-și confirme întâi emailul.';
  return 'Nu am putut schimba rolul. Verifică-ți conexiunea la internet și încearcă din nou.';
}

/** The text of a refused change of DS-006 that has no field of its own. */
export function categoryRefusal(r: Failed): string {
  if (r.code === 'has_sesizari') return 'Elementul are sesizări, așa că nu se poate șterge. Reîncarcă pagina: îl poți scoate din formularul de raportare.';
  if (r.code === 'only_subcategory') return 'E singura subcategorie a categoriei: fiecare sesizare are una, așa că nu se șterge.';
  return 'Nu am putut salva. Verifică-ți conexiunea la internet și încearcă din nou.';
}

export const ROLE: Record<Role, { name: string; many: string; icon: string; hint: string }> = {
  cetatean: { name: 'Cetățean', many: 'Cetățeni', icon: 'i-user', hint: 'Raportează, votează, comentează și urmărește sesizări.' },
  operator: { name: 'Operator', many: 'Operatori', icon: 'i-triage', hint: 'Triază sesizările: schimbă statusul, unește și desparte duplicate. Nu raportează, nu votează și nu urmărește.' },
  admin: { name: 'Admin', many: 'Admini', icon: 'i-settings', hint: 'Tot ce face un operator, plus categoriile, SLA-urile și rolurile. Nu raportează, nu votează și nu urmărește.' },
};

const fmt = (n: number) => n.toLocaleString('ro-RO');
const norm = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** The accounts in the list: the role filter, then the search by name or email, without case or diacritics (Q-042). The server's order stays. */
export function usersShown(list: AdminUser[], filter: Role | 'toate', query: string): AdminUser[] {
  const q = norm(query);
  return list.filter(u => (filter === 'toate' || u.role === filter) && (!q || norm(u.name).includes(q) || norm(u.email).includes(q)));
}

/** What changes for the account before the role is confirmed (D-022). */
export function effectItems(u: AdminUser, to: Role): string[] {
  const from = u.role;
  if (from === to) return [];
  if (from === 'cetatean') return [
    `Cele ${u.votes === 1 ? 'un vot' : `${fmt(u.votes)} ${de(u.votes)}voturi`} ale contului nu mai contează cât timp e ${ROLE[to].name.toLowerCase()}. Nu se șterg: contează din nou dacă revine la cetățean.`,
    `${u.follows === 1 ? 'Urmărirea rămâne' : `Cele ${fmt(u.follows)} ${de(u.follows)}urmăriri rămân`}, dar nu mai trimit emailuri de notificare. Pornesc din nou dacă revine la cetățean.`,
    'Nu mai poate raporta, vota sau urmări sesizări; le vede pe toate în coada de triaj. Sesizările raportate până acum rămân. Dacă locuiește în cartier, raportează și votează cu un cont separat de cetățean, pe altă adresă de email.',
    to === 'admin' ? 'Poate schimba statusul, uni sesizări, și în plus categoriile, SLA-urile și rolurile.' : 'Poate schimba statusul și uni sau despărți sesizări.',
  ];
  if (to === 'cetatean') return [
    `Voturile lui (${fmt(u.votes)}) contează din nou: nu s-au șters cât a fost ${ROLE[from].name.toLowerCase()}.`,
    `Urmăririle lui (${fmt(u.follows)}) trimit iar emailuri de notificare.`,
    'Poate raporta, vota și urmări din nou sesizări.',
    `Pierde accesul la coada de triaj${from === 'admin' ? ' și la Administrare' : ''}. Sesizările pe care le-a raportat rămân.`,
  ];
  return to === 'operator' ? ['Pierde accesul la Administrare (categorii, SLA, utilizatori). Rămâne în coada de triaj.']
    : ['Primește acces la Administrare: categorii, SLA-uri și rolurile tuturor, inclusiv ale celorlalți admini.'];
}

/** The success message after a role change: what changed for the account's votes and follows (D-022). `u` is the account before the change. */
export function doneText(u: AdminUser, from: Role, to: Role): string {
  const r = ROLE[to].name.toLowerCase();
  return from === 'cetatean'
    ? `${u.votes === 1 ? 'Votul contului nu mai contează' : `Cele ${fmt(u.votes)} ${de(u.votes)}voturi ale contului nu mai contează`} cât e ${r}; nu s-au șters. Urmăririle rămân, fără emailuri. Contul nu mai poate raporta și vede de acum coada de triaj.`
    : to === 'cetatean' ? 'Voturile lui contează din nou, iar urmăririle lui trimit iar emailuri de notificare. Contul poate raporta din nou și nu mai vede coada de triaj.'
    : to === 'operator' ? 'Contul nu mai vede Administrare; rămâne în coada de triaj.' : 'Contul vede de acum Administrare.';
}
