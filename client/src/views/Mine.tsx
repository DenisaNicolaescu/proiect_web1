// DS-009 · Sesizările mele (Bucata 14), built from docs/design/mocks/DS-009.html: /me/reports. Two tabs, "Raportate de mine" and "Urmărite",
// each newest first (Q-032, ordered by the server); a row opens DS-002. The tab is in the URL (?fila=urmarite). A Vizitator is offered DS-007
// and comes back here (PATTERN-004); an unconfirmed account (D-017) sees empty lists and "Verifică-ți emailul ca să poți raporta" without any
// request; an Operator or Admin gets "Ca să-ți vezi sesizările, folosește contul tău de cetățean." (D-022). The anonymous mark is the author's alone (Q-018).
import './Mine.css';
import type { MySesizari, MyListItem } from '@proiect/shared';
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { thumbUrl, useApi } from '../api';
import { authCall, loginHref, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { CitizenOnly } from '../components/CitizenOnly';
import { Icon } from '../components/Icon';
import { StatusBadge, TermenBadge } from '../components/Status';
import { Toast } from '../components/Toast';
import { MINE_API, TABS, count, mergedLink, otherTab, persoane, readTab, rowTags, tabControls, tabQuery, type Tab } from '../mine';
import { Link, navigate } from '../router';
import { useDesktop } from '../useDesktop';
import { MINE_TITLE, useTitle } from './useTitle';

const PATH = '/me/reports';
const RESEND_MS = 60_000; // D-016
const NAMES: Record<Tab, string> = { raportate: 'Raportate de mine', urmarite: 'Urmărite' };

export function Mine({ search }: { search: string }) {
  useTitle(MINE_TITLE, true); // a personal page: not indexed (as Q-058 for the account pages)
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const tab = readTab(search);
  const citizen = user?.role === 'cetatean';
  const confirmed = citizen && user.confirmed;
  const { load, retry } = useApi<MySesizari>(confirmed ? MINE_API : null);

  let content: ReactNode;
  if (user === undefined) content = <Page><Loading /></Page>;
  else if (user === null) content = <Visitor />;
  else if (!citizen) content = <CitizenOnly title="Ca să-ți vezi sesizările, folosește contul tău de cetățean." admin={user.role === 'admin'} />;
  else content = (
    <Page>
      {!confirmed && <VerifyNote />}
      <Tabs tab={tab} counts={confirmed ? (load.status === 'ok' ? load.data : null) : { reported: [], following: [] }} />
      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {!confirmed ? <Empty tab={tab} blocked />
          : load.status === 'loading' || load.status === 'notfound' ? <Skeleton />
          : load.status === 'error' ? <Failed retry={retry} />
          : <Panel tab={tab} items={tab === 'raportate' ? load.data.reported : load.data.following} />}
      </div>
    </Page>
  );

  return (
    <div className={`app ds-009 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-009" />
      <main className="page"><Toast />{content}</main>
    </div>
  );
}

const Page = ({ children }: { children: ReactNode }) => <div className="mine"><h1 className="mine-h">Sesizările mele</h1>{children}</div>;

function Visitor() {
  return (
    <div className="mine"><div className="msg msg-note redirect" role="status">
      <h1 className="msg-title"><Icon id="i-login" />Intră în cont ca să-ți vezi sesizările</h1>
      <p>Pagina e doar pentru cine are cont. Te ducem la intrarea în cont, iar apoi te întorci aici.</p>
      <Link className="btn btn-primary" href={loginHref('DS-009')}><Icon id="i-login" />Intră în cont</Link></div></div>
  );
}

/** D-017: the lists are empty until the email is confirmed; the resend and the change of address are those of DS-010 (60 s, D-016). */
function VerifyNote() {
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!resent) return;
    const t = window.setTimeout(() => setResent(false), RESEND_MS);
    return () => clearTimeout(t);
  }, [resent]);
  async function resend() {
    setBusy(true);
    const r = await authCall('/confirm/resend');
    setBusy(false);
    if (r.ok) setResent(true);
  }
  if (resent) return (
    <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Ți-am trimis din nou emailul</div>
      <p>Deschide linkul din email, apoi revino aici. Poți cere altul peste 60 de secunde.</p></div>
  );
  return (
    <div className="msg msg-note"><div className="msg-title"><Icon id="i-mail" />Verifică-ți emailul ca să poți raporta</div>
      <p>Ți-am trimis un link de confirmare când ți-ai făcut contul. Până îl deschizi, nu poți raporta, vota, comenta sau urmări sesizări, așa că listele de aici sunt goale.</p>
      <div className="btns"><button type="button" className="btn btn-secondary btn-sm" onClick={resend} disabled={busy}><Icon id="i-refresh" />Retrimite emailul</button>
        <Link className="btn btn-ghost btn-sm" href={loginHref('DS-009')}><Icon id="i-mail" />Schimbă adresa</Link></div></div>
  );
}

/** The counts show once the lists are loaded (the mock hides them while loading and on error). */
function Tabs({ tab, counts, panel = true }: { tab: Tab; counts: MySesizari | null; panel?: boolean }) {
  const go = (t: Tab) => navigate(`${PATH}${tabQuery(t)}`, { replace: true });
  const n = (t: Tab) => (counts ? (t === 'raportate' ? counts.reported : counts.following).length : null);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = otherTab(tab);
    go(next);
    requestAnimationFrame(() => document.getElementById(`tab-${next}`)?.focus());
  };
  return (
    <div className="auth-tabs" role="tablist" aria-label="Sesizările mele" onKeyDown={onKey}>
      {TABS.map(t => (
        <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls={tabControls(panel)} tabIndex={tab === t ? 0 : -1} onClick={() => go(t)}>
          {NAMES[t]}{n(t) !== null && <> <span className="tab-count">({count(n(t)!)})</span></>}</button>))}
    </div>
  );
}

function Panel({ tab, items }: { tab: Tab; items: MyListItem[] }) {
  if (!items.length) return <Empty tab={tab} />;
  return <ul className="list">{items.map(i => <Row key={i.id} i={i} tab={tab} />)}</ul>;
}

/** One sesizare: the title link covers the row (DS-002); the merge link sits above it. Q-018: only the author sees "Raportată anonim". */
function Row({ i, tab }: { i: MyListItem; tab: Tab }) {
  const into = mergedLink(i);
  const tags = rowTags(i, tab);
  return (
    <li className="row">
      <span className="thumb"><img src={thumbUrl(i.id)} alt="" width={64} height={64} loading="lazy" /></span>
      <div className="row-body">
        <div className="row-top"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} />
          {tags.anonymous && <span className="tag"><Icon id="i-user-off" />Raportată anonim</span>}
          {tags.own && <span className="tag"><Icon id="i-user" />Raportată de tine</span>}</div>
        <h2 className="row-title"><Link className="row-link" href={`/issues/${i.id}`}>{i.title}</Link></h2>
        <div className="row-meta"><TermenBadge termen={i.termen} />
          <span className="meta"><Icon id="i-votes" /><span className="num">{persoane(i.votes)}</span></span></div>
        {into && <Link className="merged-into" href={into.href}><Icon id="i-fuzionata" />{into.text}</Link>}
      </div>
      <span className="chev"><Icon id="i-chevron" /></span>
    </li>
  );
}

function Empty({ tab, blocked = false }: { tab: Tab; blocked?: boolean }) {
  if (tab === 'urmarite') return (
    <div className="msg msg-empty"><span className="ico"><Icon id="i-bell" size="lg" /></span>
      <strong>Nu urmărești încă nicio sesizare</strong>
      <p className="muted">Aici apar sesizările pe care le urmărești: cele raportate de tine și cele la care ai apăsat „Urmărește”. Primești un email când li se schimbă statusul.</p>
      <div className="btns"><Link className="btn btn-secondary" href="/"><Icon id="i-map" />Vezi sesizările pe hartă</Link></div></div>
  );
  return (
    <div className="msg msg-empty"><span className="ico"><Icon id="i-bookmark" size="lg" /></span>
      <strong>Nu ai raportat încă nicio sesizare</strong>
      <p className="muted">Aici apar sesizările trimise de tine, cu statusul și termenul lor, inclusiv cele trimise anonim.</p>
      <div className="btns">{blocked
        ? <button type="button" className="btn btn-primary" disabled><Icon id="i-lock" />Raportează o problemă</button>
        : <Link className="btn btn-primary" href="/report"><Icon id="i-plus" />Raportează o problemă</Link>}
        <Link className="btn btn-secondary" href="/"><Icon id="i-map" />Vezi harta</Link></div></div>
  );
}

function Loading() {
  return <><Tabs tab="raportate" counts={null} panel={false} /><Skeleton /></>;
}

function Skeleton() {
  return (<>
    <p className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizările tale…</p>
    <ul className="list" aria-busy="true">{[0, 1, 2].map(k => (
      <li key={k} className="sk-card"><span className="thumb" /><div className="sk-lines"><span className="sk w-30" /><span className="sk w-90" /><span className="sk w-60" /></div></li>))}</ul>
  </>);
}

function Failed({ retry }: { retry: () => void }) {
  return (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizările tale</div>
      <p>Verifică-ți conexiunea la internet și încearcă din nou. Sesizările tale sunt în siguranță.</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></div>
  );
}
