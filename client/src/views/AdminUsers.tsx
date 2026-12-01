// DS-013 · Utilizatori și roluri (Bucata 15), built from docs/design/mocks/DS-013.html: /admin/users, only for an Admin (D-022). Every account,
// newest registration first (GET /api/admin/users, Q-042), filtered by role and searched by name or email here (client/src/admin.ts); the role dialog
// shows what changes before it is confirmed (D-022) and the server refuses your own role, an unconfirmed account and the last Admin (D-021 (4),
// Q-039, Q-041). No blocking (Q-040) and no deleting (D-018). The dialog is in this view, over the dimmed list, as the mock draws it.
import './AdminUsers.css';
import { plural, type AdminUser, type Role } from '@proiect/shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ROLE, adminCall, doneText, effectItems, roleRefusal, usersShown } from '../admin';
import { useApi } from '../api';
import { useSession } from '../auth';
import { AdminTabs } from '../components/AdminTabs';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { NoAccess } from '../components/NoAccess';
import { dayText } from '../format';
import { useDesktop } from '../useDesktop';
import { ADMIN_USERS_TITLE, useTitle } from './useTitle';

const conturi = (n: number) => plural(n, 'cont', 'conturi');
const ROLES: Role[] = ['cetatean', 'operator', 'admin'];
type Filter = Role | 'toate';
interface Pick { id: number; to: Role }
interface Done { user: AdminUser; from: Role }

export function AdminUsers() {
  useTitle(ADMIN_USERS_TITLE, true); // a work page: not indexed
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const admin = user?.role === 'admin';
  const { load, retry, refresh } = useApi<AdminUser[]>(admin ? '/api/admin/users' : null);
  const [filter, setFilter] = useState<Filter>('toate');
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<Pick | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const list = load.status === 'ok' ? load.data : null;
  const target = pick && list?.find(u => u.id === pick.id);

  const open = (u: AdminUser) => { setPick({ id: u.id, to: u.role }); setError(null); setDone(null); };
  const close = () => { setPick(null); setError(null); };
  async function confirm() {
    if (!target || !pick || busy) return;
    setBusy(true); setError(null);
    const r = await adminCall<AdminUser>('PUT', `/users/${target.id}/role`, { role: pick.to });
    setBusy(false);
    if (r.ok) { setDone({ user: r.data, from: target.role }); setPick(null); refresh(); return; }
    // a refusal says why; a failure to reach the server keeps the mock's text (the role stayed as it was)
    setError(r.code ? roleRefusal(r) : `Verifică-ți conexiunea la internet și încearcă din nou. Rolul a rămas ${ROLE[target.role].name.toLowerCase()}.`);
  }

  const dialog = target && pick ? <RoleDialog u={target} to={pick.to} admins={list!.filter(u => u.role === 'admin').length} busy={busy} error={error}
    onPick={to => { setPick({ id: target.id, to }); setError(null); }} onClose={close} onConfirm={confirm} /> : null;
  let content: ReactNode;
  if (user === undefined) content = <div className="wrap"><Loading /></div>;
  else if (!admin) content = <NoAccess admin />;
  else if (load.status === 'loading') content = <div className="wrap"><Loading /></div>;
  else if (!list) content = <div className="wrap"><Failed retry={retry} /></div>;
  else content = (
    <div className="wrap" {...(dialog ? { inert: true, 'aria-hidden': true } : {})}>
      <div className="head"><h1 className="title">Utilizatori și roluri</h1><AdminTabs current="DS-013" />
        <p className="hint">Fiecare cont are un singur rol. Un cont nou e mereu cetățean; aici îl faci operator sau admin. {conturi(list.length)}.</p>
        {done && <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />{done.user.name} e acum {ROLE[done.user.role].name.toLowerCase()}</div>
          <p>{doneText(done.user, done.from, done.user.role)}</p></div>}</div>
      <Users list={list} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} onOpen={open} />
    </div>
  );
  return (
    <div className={`app ds-013 ${desktop ? 'is-desktop' : 'is-phone'}${dialog ? ' has-dialog' : ''}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-013" />
      <main className="page">{content}</main>
      {dialog}
    </div>
  );
}

function Loading() {
  const sk = (w: string, h = 'var(--space-3)') => <span className="sk" style={{ display: 'block', width: w, height: h }} />;
  return (<>
    <div className="head"><h1 className="title">Utilizatori și roluri</h1><AdminTabs current="DS-013" /><div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă utilizatorii…</div></div>
    <div aria-busy="true" style={{ display: 'grid', gap: 'var(--space-2)' }}>{[1, 2, 3, 4, 5].map(k => <div key={k} className="sk-card"><div className="sk-lines">{sk('40%', 'var(--space-4)')}{sk('65%')}{sk('30%')}</div></div>)}</div>
  </>);
}

const Failed = ({ retry }: { retry: () => void }) => (<>
  <div className="head"><h1 className="title">Utilizatori și roluri</h1><AdminTabs current="DS-013" /></div>
  <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca utilizatorii</div>
    <p>Verifică-ți conexiunea la internet și încearcă din nou. Nu s-a schimbat niciun rol.</p>
    <button type="button" className="btn btn-secondary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></div>
</>);

const RolePill = ({ r }: { r: Role }) => <span className="pill"><Icon id={ROLE[r].icon} />{ROLE[r].name}</span>;
const ConfPill = ({ ok }: { ok: boolean }) => ok ? <span className="pill pill-ok"><Icon id="i-rezolvata" />Confirmat</span> : <span className="pill pill-wait"><Icon id="i-clock" />Neconfirmat</span>;

function Users({ list, filter, setFilter, query, setQuery, onOpen }: { list: AdminUser[]; filter: Filter; setFilter: (f: Filter) => void; query: string;
  setQuery: (q: string) => void; onOpen: (u: AdminUser) => void }) {
  const rows = usersShown(list, filter, query);
  const alone = list.length === 1 && list[0]!.you; // only you: nothing to search
  const admins = list.filter(u => u.role === 'admin').length;
  const count = (r: Filter) => r === 'toate' ? list.length : list.filter(u => u.role === r).length;
  const chips = ([['toate', 'Toate'], ...ROLES.map(r => [r, ROLE[r].many])] as [Filter, string][]).map(([k, label]) => (
    <button key={k} type="button" className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>
      {k !== 'toate' && <Icon id={ROLE[k].icon} />}{label} <span className="num muted">({count(k)})</span></button>));
  let body: ReactNode;
  if (alone) body = (<>
    <div className="msg msg-empty"><span className="ico"><Icon id="i-votes" size="lg" /></span><div className="msg-title">Încă nu s-a înregistrat nimeni în afară de tine</div>
      <p className="muted">Aici apar conturile, cele mai noi primele, după ce oamenii se înregistrează. Apoi poți face operator pe cine triază sesizările.</p></div>
    <ol className="rows">{rows.map(u => <Row key={u.id} u={u} admins={admins} onOpen={onOpen} />)}</ol></>);
  else if (!rows.length) body = (
    <div className="msg msg-empty" role="status"><span className="ico"><Icon id="i-search" size="lg" /></span><div className="msg-title">Niciun cont nu se potrivește</div>
      <p className="muted">Nu am găsit „{query.trim()}”{filter !== 'toate' ? ` printre ${ROLE[filter].many.toLowerCase()}` : ''}. Verifică numele sau emailul, sau caută doar o parte din el.</p>
      <div className="btns"><button type="button" className="btn btn-secondary" onClick={() => { setQuery(''); setFilter('toate'); }}><Icon id="i-x" />Șterge căutarea</button></div></div>);
  else body = (<>
    <p className="hint" role="status">{conturi(rows.length)} în listă, cele mai noi primele</p>
    <div className="table-head" aria-hidden="true"><span>Nume și email</span><span>Rol</span><span>Stare cont</span><span>Înregistrat</span><span /></div>
    <ol className="rows" aria-label="Conturi, cele mai noi primele">{rows.map(u => <Row key={u.id} u={u} admins={admins} onOpen={onOpen} />)}</ol></>);
  return (<>
    {!alone && <section className="filters" aria-label="Căutare și filtru">
      <div className="field"><label htmlFor="q">Caută după nume sau email</label>
        <div className="search"><Icon id="i-search" /><input className="input" id="q" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="de ex. Ana sau ana@exemplu.ro" autoComplete="off" /></div></div>
      <fieldset className="f-role"><legend>Rol</legend><div className="chips">{chips}</div></fieldset></section>}
    <section className="list" aria-label="Lista conturilor">{body}</section></>);
}

function Row({ u, admins, onOpen }: { u: AdminUser; admins: number; onOpen: (u: AdminUser) => void }) {
  let end: ReactNode;
  if (u.you) end = <div className="row-end"><p className="why"><Icon id="i-lock" /><span>Nu îți poți schimba propriul rol. {admins === 1
    ? 'Doar tu ești admin, iar aplicația are nevoie de cel puțin unul: numește întâi alt admin.' : 'Îl poate schimba alt admin.'}</span></p></div>;
  else if (!u.confirmed) end = <div className="row-end"><button type="button" className="btn btn-secondary btn-sm" disabled aria-describedby={`why-${u.id}`}><Icon id="i-refresh" />Schimbă rolul</button>
    <p className="why" id={`why-${u.id}`}><Icon id="i-mail" /><span>Contul trebuie să-și confirme întâi emailul.</span></p></div>;
  else end = <div className="row-end"><button type="button" className="btn btn-secondary btn-sm" aria-label={`Schimbă rolul: ${u.name}`} onClick={() => onOpen(u)}><Icon id="i-refresh" />Schimbă rolul</button></div>;
  return (
    <li className={`row${u.you ? ' is-you' : ''}`}>
      <div className="who"><div className="who-name"><span>{u.name}</span>{u.you && <span className="pill pill-you"><Icon id="i-user" />Tu</span>}</div>
        <div className="who-email">{u.email}</div></div>
      <div className="cells">
        <div className="cell"><span className="cell-label">Rol</span><RolePill r={u.role} /></div>
        <div className="cell"><span className="cell-label">Stare cont</span><ConfPill ok={u.confirmed} /></div>
        <div className="cell"><span className="cell-label">Înregistrat</span><time className="num" dateTime={u.registeredAt}>{dayText(new Date(u.registeredAt))}</time></div>
      </div>{end}</li>
  );
}

function RoleDialog({ u, to, admins, busy, error, onPick, onClose, onConfirm }: { u: AdminUser; to: Role; admins: number; busy: boolean; error: string | null;
  onPick: (r: Role) => void; onClose: () => void; onConfirm: () => void }) {
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const last = u.role === 'admin' && to !== 'admin' && admins === 1;
  const items = effectItems(u, to);
  return (<>
    <div className="scrim" />
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-h" onKeyDown={e => { if (e.key === 'Escape' && !busy) onClose(); }}>
      <div className="dialog-head"><div><h2 className="dialog-title" id="dlg-h">Schimbă rolul</h2><p className="dialog-sub">{u.name} · {u.email}</p></div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Închide" disabled={busy}><Icon id="i-x" /></button></div>
      <div className="dialog-body"><fieldset className="choices"><legend>Rolul nou</legend>
        {ROLES.map(k => (
          <label key={k} className="choice"><input type="radio" name="role" value={k} checked={k === to} disabled={busy} onChange={() => onPick(k)} ref={k === u.role ? first : undefined} />
            <span className="choice-body"><strong><Icon id={ROLE[k].icon} />{ROLE[k].name}{k === u.role && <span className="cur-tag">rolul de acum</span>}</strong>
              <span className="hint">{ROLE[k].hint}</span></span></label>))}</fieldset>
        {last ? <p className="field-error"><Icon id="i-alert" /><span>Contul e singurul admin: aplicația are nevoie de cel puțin unul. Numește întâi alt admin.</span></p>
          : items.length ? <div className="msg msg-note effect"><div className="msg-title"><Icon id="i-excl" />Ce se schimbă pentru {u.name}</div><ul>{items.map(t => <li key={t}>{t}</li>)}</ul></div>
          : <p className="hint">Alege un alt rol ca să vezi ce se schimbă.</p>}
        {error && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut schimba rolul</div><p>{error}</p></div>}</div>
      <div className="dialog-foot"><button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Renunță</button>
        {busy ? <button type="button" className="btn btn-primary" disabled aria-busy="true"><Icon id="i-hourglass" />Se salvează…</button>
          : <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={to === u.role || last}><Icon id={error ? 'i-refresh' : 'i-rezolvata'} />{error ? 'Încearcă din nou' : `Schimbă în ${ROLE[to].name.toLowerCase()}`}</button>}</div></div>
  </>);
}
