// DS-004 · Coada de triaj (Bucata 11b), built from docs/design/mocks/DS-004.html: the sesizări by SLA (Q-025, ordered by the server),
// filtered by status, category and street on the server and searched here (Q-074, client/src/triage.ts); the filters live in the
// URL, so DS-011 comes back to them. The row opens DS-002; "Schimbă statusul" opens DS-011 (?din=DS-004, Q-073). A Vizitator,
// Cetățean or unconfirmed account sees "Nu ai acces la această pagină" (D-022). Bucata 12: "Posibil duplicat" on a row (Q-071) opens DS-012 with the closest candidate.
import './TriageQueue.css';
import { STATUS_NAMES, de, FILTER_STATUSES, subName, type Category, type FilterStatus, type SesizareListItem, type TriageQueue as Queue } from '@proiect/shared';
import { useState } from 'react';
import { thumbUrl, useApi } from '../api';
import { useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { NoAccess } from '../components/NoAccess';
import { SlaBadge, StatusBadge, statusIcon } from '../components/Status';
import { Toast } from '../components/Toast';
import { streets } from '../report';
import { Link, navigate } from '../router';
import { OPEN_STATUSES, queueActive, queueApiPath, readQueue, searchMatches, writeQueue, type QueueFilters } from '../triage';
import { useDesktop } from '../useDesktop';
import { TRIAGE_TITLE, useTitle } from './useTitle';

const PATH = '/operator/triage';
const fmt = (n: number) => n.toLocaleString('ro-RO');
const persoane = (n: number) => (n === 1 ? '1 persoană afectată' : `${fmt(n)} ${de(n)}persoane afectate`);
const sesizari = (n: number) => (n === 1 ? '1 sesizare' : `${fmt(n)} ${de(n)}sesizări`);

export function TriageQueue({ search }: { search: string }) {
  useTitle(TRIAGE_TITLE, true); // a work page: not indexed (as Q-058 for the account pages)
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const staff = !!user && user.role !== 'cetatean'; // D-022
  const f = readQueue(search);
  // With every status unchecked nothing is listed; the default queue is still asked, for the summary
  const { load, retry } = useApi<Queue>(staff ? queueApiPath(f) ?? '/api/triage' : null);

  let content;
  if (user === undefined || (staff && load.status === 'loading')) content = <div className="wrap"><Loading /></div>;
  else if (!staff) content = <NoAccess />;
  else if (load.status !== 'ok') content = (
    <div className="wrap"><div className="head"><h1 className="title">Coada de triaj</h1></div>
      <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca coada de triaj</div>
        <p>Verifică-ți conexiunea la internet și încearcă din nou. Dacă problema continuă, revino peste câteva minute.</p>
        <button type="button" className="btn btn-secondary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></div></div>
  );
  else content = <Loaded queue={load.data} f={f} desktop={desktop} />;

  return (
    <div className={`app ds-004 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-004" />
      <main className="page"><Toast />{content}</main>
    </div>
  );
}

function Loading() {
  const card = (k: number) => <div key={k} className="sk-card"><span className="thumb" /><div className="sk-lines">
    <span className="sk w-25" /><span className="sk w-90" /><span className="sk w-60" />
    <span className="sk w-40" /></div></div>;
  return (<>
    <div className="head"><h1 className="title">Coada de triaj</h1><div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizările…</div></div>
    <div className="sk-block sk-filters" /><div aria-busy="true" className="sk-list">{[0, 1, 2, 3, 4].map(card)}</div>
  </>);
}

function Loaded({ queue, f, desktop }: { queue: Queue; f: QueueFilters; desktop: boolean }) {
  const here = `${PATH}${writeQueue(f)}`;
  const set = (next: Partial<QueueFilters>) => navigate(`${PATH}${writeQueue({ ...f, ...next })}`, { replace: true });
  const rows = f.status.length ? queue.items.filter(i => searchMatches(i, f.q)) : [];
  const nothing = queue.open === 0 && queue.items.length === 0 && !queueActive(f); // the queue itself is empty

  const head = (
    <div className="head"><h1 className="title">Coada de triaj</h1>
      <p className="hint">Ordonate după SLA: întâi cele cu SLA depășit, apoi cele cu cele mai puține zile lucrătoare rămase.</p>
      {queue.open > 0 && <p className="summary" role="status"><span><strong>{fmt(queue.open)}</strong> {queue.open === 1 ? 'sesizare deschisă' : `${de(queue.open)}sesizări deschise`}</span>
        {queue.late > 0 && <span className="badge badge-danger"><Icon id="i-alert" />{queue.late === 1 ? '1 cu SLA depășit' : `${fmt(queue.late)} ${de(queue.late)}cu SLA depășit`}</span>}</p>}
    </div>
  );

  let list;
  if (nothing) list = (
    <div className="msg msg-empty"><span className="ico"><Icon id="i-triage" size="lg" /></span><div className="msg-title">Nicio sesizare de triat</div>
      <p className="muted">Aici apar sesizările noi, confirmate și în lucru, ordonate după SLA. Când un cetățean raportează o problemă, o vezi aici.</p>
      <div className="btns"><Link className="btn btn-secondary" href="/"><Icon id="i-map" />Vezi harta</Link></div></div>
  );
  else if (!rows.length) list = (
    <div className="msg msg-empty" role="status"><span className="ico"><Icon id="i-search" size="lg" /></span><div className="msg-title">Nicio sesizare nu se potrivește</div>
      <p className="muted">Schimbă căutarea sau filtrele. Sesizările fuzionate nu apar în coadă: le găsești la sesizarea principală.</p>
      <div className="btns"><button type="button" className="btn btn-secondary" onClick={() => navigate(PATH, { replace: true })}><Icon id="i-x" />Șterge filtrele</button></div></div>
  );
  else list = (<>
    <p className="hint" role="status">{sesizari(rows.length)} în listă</p>
    <div className="table-head" aria-hidden="true"><span>Sesizare</span><span>Categorie</span><span>Stradă</span><span>Status și SLA</span><span>Persoane afectate</span><span /></div>
    <ol className="rows" aria-label="Sesizări, ordonate după SLA">{rows.map(i => <Row key={i.id} i={i} back={here} dup={queue.duplicates?.[i.id]} />)}</ol>
  </>);

  return (
    <div className="wrap">{head}{!nothing && <Filters f={f} set={set} desktop={desktop} />}<section aria-label="Lista sesizărilor">{list}</section></div>
  );
}

function Filters({ f, set, desktop }: { f: QueueFilters; set: (next: Partial<QueueFilters>) => void; desktop: boolean }) {
  const [open, setOpen] = useState(false);
  const cats = useApi<Category[]>('/api/categories');
  const categories = cats.load.status === 'ok' ? cats.load.data : [];
  const n = (f.categorie !== null ? 1 : 0) + (f.strada !== null ? 1 : 0)
    + (f.status.length === OPEN_STATUSES.length && OPEN_STATUSES.every(s => f.status.includes(s)) ? 0 : 1);
  const toggle = (s: FilterStatus) => set({ status: f.status.includes(s) ? f.status.filter(x => x !== s) : [...f.status, s] });

  const searchField = (
    <div className="field"><label htmlFor="q">Caută după titlu sau #id</label>
      <div className="search"><Icon id="i-search" /><input className="input" id="q" type="search" value={f.q} placeholder="de ex. groapă sau #14"
        autoComplete="off" onChange={e => set({ q: e.target.value })} /></div></div>
  );
  if (!desktop && !open) return (
    <section className="filters" aria-label="Căutare și filtre">{searchField}
      <button type="button" className="btn btn-secondary filters-toggle" aria-expanded="false" aria-controls="f-more" onClick={() => setOpen(true)}>
        <Icon id="i-filter" />Filtre{n > 0 && <> <span className="num">({n})</span></>}</button></section>
  );
  return (
    <section className="filters" aria-label="Căutare și filtre" id="f-more">
      <fieldset className="f-status"><legend>Status</legend><div className="chips">
        {FILTER_STATUSES.map(s => (
          <button key={s} type="button" className={`chip st-${s}`} aria-pressed={f.status.includes(s)} onClick={() => toggle(s)}>
            <Icon id={statusIcon(s)} />{STATUS_NAMES[s]}<span className="check"><Icon id="i-rezolvata" /></span></button>))}
      </div></fieldset>
      {searchField}
      <div className="field"><label htmlFor="f-cat">Categorie</label>
        <select className="select" id="f-cat" value={f.categorie ?? ''} onChange={e => set({ categorie: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Toate categoriile</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="field"><label htmlFor="f-street">Stradă</label>
        <select className="select" id="f-street" value={f.strada ?? ''} onChange={e => set({ strada: e.target.value || null })}>
          <option value="">Toate străzile</option>{streets.names.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      <div className="f-foot">{queueActive(f)
        ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(PATH, { replace: true })}><Icon id="i-x" />Șterge filtrele</button>
        : <span className="hint">Implicit: sesizările deschise (nouă, confirmată, în lucru).</span>}
        {!desktop && <button type="button" className="btn btn-secondary btn-sm" aria-expanded="true" aria-controls="f-more" onClick={() => setOpen(false)}>Ascunde filtrele</button>}</div>
    </section>
  );
}

/** One sesizare: the title link covers the row (DS-002); "Schimbă statusul" sits above it and opens DS-011, which comes back here. */
function Row({ i, back, dup }: { i: SesizareListItem; back: string; dup: number | undefined }) {
  const late = !!i.termen && 'over' in i.termen;
  const sla = i.termen ? <SlaBadge termen={i.termen} /> : <><span className="muted">—</span><span className="sr-only">Fără SLA: sesizare închisă</span></>;
  return (
    <li className={`row${late ? ' is-late' : ''}`}>
      <div className="row-top">
        <span className="thumb"><img src={thumbUrl(i.id)} alt="" width={64} height={64} loading="lazy" /></span>
        <div className="row-main"><div className="idrow"><span className="card-id">#{i.id}</span><span className="phone-only"><StatusBadge status={i.status} /></span></div>
          <Link className="row-title" href={`/issues/${i.id}`}>{i.title}</Link></div></div>
      <div className="cells">
        <div className="cell"><span className="cell-label">Categorie</span><span>{i.category}</span><span className="muted">{subName(i.subcategory)}</span></div>
        <div className="cell"><span className="cell-label">Stradă</span><span>{i.street}</span></div>
        <div className="cell desk-only"><span className="cell-label">Status și SLA</span><StatusBadge status={i.status} />{sla}</div>
        <div className="cell phone-only cell-wide"><span className="cell-label">SLA</span>{sla}</div>
        <div className="cell"><span className="cell-label">Persoane afectate</span><span className="people"><Icon id="i-votes" />
          <strong className="count-num">{fmt(i.votes)}</strong><span className="sr-only">{persoane(i.votes)}</span></span></div>
      </div>
      {dup !== undefined && <div className="dupline above"><span className="dup-tag"><Icon id="i-fuzionata" />Posibil duplicat</span>
        <Link className="dup-link" href={`/issues/${i.id}/merge?cu=${dup}&din=DS-004`} back={back}
          aria-label={`Unește #${i.id} cu #${dup}`}>cu #{dup}</Link></div>}
      <Link className="btn btn-secondary btn-sm btn-change above" href={`/issues/${i.id}/status?din=DS-004`} back={back}
        aria-label={`Schimbă statusul sesizării #${i.id}`}><Icon id="i-refresh" />Schimbă statusul</Link>
    </li>
  );
}
