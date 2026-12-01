// DS-012 · Unește și anulează unirea (Bucata 12), built from docs/design/mocks/DS-012.html, at /issues/:id/merge?cu=N and
// /issues/:id/unmerge: a dialog over the dimmed screen it came from (?din=DS-004: the queue, otherwise DS-002; PATTERN-003), so the
// page keeps one <h1>. Merge: the D-005 / D-030 check is shown, the operator picks the primary and sees the effect before confirming
// (unique votes, comments, followers, history); nothing is deleted, so the unmerge puts everything back. The refusals: the sesizare
// merged meanwhile (the mock's conflict), a pair that is no longer a duplicate, and "Nu am putut" for anything else (client/src/merge.ts).
import './StatusChange.css';
import './MergeDialog.css';
import { STATUS_NAMES, type MergePreview, type MergeSide, type SesizareDetail, type UnmergePreview } from '@proiect/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { thumbUrl } from '../api';
import { refreshSession, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { NoAccess } from '../components/NoAccess';
import { SlaBadge, StatusBadge } from '../components/Status';
import { dayText } from '../format';
import { comentarii, loadPreview, mergeRefusal, persoane, sendMerge, urmaritori, votesCalc, type Loaded } from '../merge';
import { Link, navigate } from '../router';
import { useDesktop } from '../useDesktop';
import { mergeTitle, useTitle } from './useTitle';

const ID = /^[1-9][0-9]{0,8}$/; // the ids the server accepts (D-038)
const fmt = (n: number) => n.toLocaleString('ro-RO');

export function MergeDialog({ rawId, kind, search }: { rawId: string; kind: 'merge' | 'unmerge'; search: string }) {
  const unmerge = kind === 'unmerge';
  useTitle(mergeTitle(rawId, unmerge), true);
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const staff = !!user && user.role !== 'cetatean'; // D-022
  const params = new URLSearchParams(search);
  const cu = params.get('cu') ?? '';
  const fromQueue = params.get('din') === 'DS-004';
  const valid = ID.test(rawId) && (unmerge || ID.test(cu));
  const path = !staff || !valid ? null : unmerge ? `/api/sesizari/${rawId}/unmerge-preview` : `/api/sesizari/${rawId}/merge-preview?cu=${cu}`;
  const [load, setLoad] = useState<Loaded<MergePreview | UnmergePreview> | 'loading'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (path === null) return;
    let live = true;
    setLoad(prev => (prev !== 'loading' && attempt > 0 ? prev : 'loading'));
    void loadPreview<MergePreview | UnmergePreview>(path).then(r => { if (live) setLoad(r); });
    return () => { live = false; };
  }, [path, attempt]);
  const reload = () => setAttempt(n => n + 1);
  // Back where it came from: the queue with its filters (state.back), or the sesizare it was opened from
  const back = fromQueue ? (history.state as { back?: string } | null)?.back ?? '/operator/triage' : `/issues/${rawId}`;
  const backLabel = fromQueue ? 'Înapoi la coada de triaj' : 'Înapoi la sesizare';
  const root = `app ds-011 ds-012 ${desktop ? 'is-desktop' : 'is-phone'}`;
  // An id that is no sesizare goes to DS-002, which says "Nu am găsit sesizarea" (Q-052)
  const gone = staff && (!valid || (load !== 'loading' && load.kind === 'missing'));
  useEffect(() => { if (gone) navigate(`/issues/${encodeURIComponent(rawId)}`, { replace: true }); }, [gone, rawId]);

  if (user !== undefined && !staff) return (
    <div className={root}><AppBar desktop={desktop} brandH1={false} /><main className="page"><NoAccess /></main></div>
  );
  if (gone) return null;

  const title = unmerge ? 'Anulează unirea' : 'Unește sesizările';
  const close = <Link className="btn btn-ghost btn-icon" href={back} aria-label={`Închide și ${backLabel.toLowerCase()}`}><Icon id="i-x" /></Link>;
  const shell = (sub: ReactNode, body: ReactNode, foot: ReactNode = null, busy = false) => (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t" aria-busy={busy || undefined}>
      <div className="dialog-head"><div><h1 className="dialog-title" id="dlg-t">{title}</h1>{sub}</div>{close}</div>
      <div className="dialog-body">{body}</div>{foot}</div>
  );
  let dialog: ReactNode;
  if (user === undefined || load === 'loading') dialog = shell(<span className="sk w-50" />, <>
    <div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizările…</div>
    <span className="sk w-40" /><div className="sk-block sk-choice" /><div className="sk-block sk-choice" /></>, null, true);
  else if (load.kind === 'error') dialog = shell(null,
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizările</div>
      <p>Verifică-ți conexiunea la internet și încearcă din nou. Dacă problema continuă, revino peste câteva minute.</p>
      <button type="button" className="btn btn-secondary" onClick={reload}><Icon id="i-refresh" />Încearcă din nou</button></div>);
  else if (load.kind === 'none') dialog = shell(<p className="dialog-sub"><span className="mono">#{rawId}</span> și <span className="mono">#{cu}</span></p>,
    <div className="msg msg-empty"><span className="ico"><Icon id="i-fuzionata" size="lg" /></span><div className="msg-title">#{rawId} și #{cu} nu sunt posibile duplicate</div>
      <p className="muted">Pentru unire trebuie să fie deschise, din aceeași categorie, la mai puțin de 50 m una de alta și raportate în ultimele 30 de zile.</p>
      <div className="btns"><Link className="btn btn-secondary" href={back}><Icon id="i-back" />{backLabel}</Link></div></div>);
  else if (load.kind === 'conflict') dialog = shell(null, <Conflict id={rawId} to={load.mergedInto} unmerge={unmerge} reload={reload} />,
    <div className="dialog-foot"><Link className="btn btn-secondary" href={back}>Renunță</Link></div>);
  else if (load.kind === 'missing') dialog = null; // redirected above
  else if (unmerge) dialog = <Unmerge p={load.data as UnmergePreview} shell={shell} back={back} backLabel={backLabel} fromQueue={fromQueue} reload={reload} />;
  else dialog = <Merge p={load.data as MergePreview} shell={shell} back={back} backLabel={backLabel} fromQueue={fromQueue} reload={reload} />;

  return (
    <div className={root}>
      <Behind desktop={desktop} fromQueue={fromQueue} rawId={rawId} />
      <main>{dialog}</main>
    </div>
  );
}

type Shell = (sub: ReactNode, body: ReactNode, foot?: ReactNode, busy?: boolean) => ReactNode;
type Props<T> = { p: T; shell: Shell; back: string; backLabel: string; fromQueue: boolean; reload: () => void };

/** The screen it came from, dimmed and inert (shared.js → dialogBackdrop). */
function Behind({ desktop, fromQueue, rawId }: { desktop: boolean; fromQueue: boolean; rawId: string }) {
  const card = (k: number) => <div key={k} className="sk-card"><span className="thumb" /><div className="sk-lines">
    <span className="sk w-30" /><span className="sk w-85" /><span className="sk w-55" /></div></div>;
  return (<>
    <div className="behind" aria-hidden="true" inert>
      <AppBar desktop={desktop} brandH1={false} current={fromQueue ? 'DS-004' : undefined} />
      {fromQueue ? <div className="ghost"><div className="ghost-h">Coada de triaj</div>{[0, 1, 2, 3].map(card)}</div>
        : <div className="ghost"><span className="card-id">#{rawId}</span><div className="ghost-h">Sesizarea #{rawId}</div>
            <span className="sk w-100 sk-tall" /><span className="sk w-70" /><span className="sk w-90" /></div>}
    </div>
    <div className="scrim" />
  </>);
}

/** "Eroare: deja unită": the sesizare was merged (or the unmerge done) by someone else meanwhile; nothing changed here. */
function Conflict({ id, to, unmerge, reload }: { id: string; to: number | null; unmerge: boolean; reload: () => void }) {
  return (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{unmerge ? `#${id} nu mai e unită cu alta` : `#${id} a fost deja unită cu altă sesizare`}</div>
      <p>{unmerge ? 'Între timp, alt operator a anulat unirea. Nu s-a schimbat nimic.'
        : `Între timp, alt operator a unit-o${to ? ` cu #${to}` : ''}, așa că n-am unit-o cu cealaltă. Verifică unirea${to ? ` de la #${to}` : ''} sau anuleaz-o de acolo, dacă e greșită.`}</p>
      <div className="idrow">{to !== null && <Link className="btn btn-secondary btn-sm" href={`/issues/${to}`}>Vezi #{to}<Icon id="i-chevron" /></Link>}
        <button type="button" className="btn btn-ghost btn-sm" onClick={reload}><Icon id="i-refresh" />Reîncarcă</button></div></div>
  );
}

const Effect = ({ icon, title, children }: { icon: string; title: string; children: ReactNode }) => (
  <li className="effect"><span className="effect-ico"><Icon id={icon} /></span><div className="effect-body"><strong className="h">{title}</strong>{children}</div></li>
);
const Calc = ({ sum, total }: { sum: string; total: string }) => (
  <div className="calc"><span>{sum}</span><span aria-hidden="true">→</span><span className="total">{total}</span></div>
);

function Pick({ s, other, chosen, primary, disabled, onPick }: { s: MergeSide; other: MergeSide; chosen: boolean; primary: boolean; disabled: boolean; onPick: () => void }) {
  return (
    <label className="choice pick"><input type="radio" name="primary" value={s.id} checked={chosen} disabled={disabled} onChange={onPick} />
      <span className="thumb"><img src={thumbUrl(s.id)} alt="" width={56} height={56} /></span>
      <span className="choice-body"><span className="idrow"><span className="card-id">#{s.id}</span><StatusBadge status={s.status} />
        {primary && <span className="role-tag">{chosen ? 'Principală' : `Se unește cu #${other.id}`}</span>}</span>
        <span className="pick-title">{s.title}</span>
        <span className="meta"><Icon id="i-pin" /><span>{s.street}</span></span>
        <span className="meta"><Icon id="i-votes" /><span className="num">{persoane(s.votes)}</span></span>
        {s.termen && <SlaBadge termen={s.termen} />}</span></label>
  );
}

function Merge({ p, shell, back, backLabel, fromQueue, reload }: Props<MergePreview>) {
  const [primary, setPrimary] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<'' | 'error'>('');
  const [conflict, setConflict] = useState<number | null | false>(false);
  const [done, setDone] = useState<SesizareDetail | null>(null);
  const { a, b } = p;
  const p1 = primary === null ? null : primary === a.id ? a : b, s1 = primary === null ? null : primary === a.id ? b : a;
  const e = primary === null ? null : p.effects[primary]!;
  const sub = <p className="dialog-sub"><span className="mono">#{a.id}</span> și <span className="mono">#{b.id}</span>, posibile duplicate</p>;

  async function go() {
    if (saving || !p1 || !s1) return;
    setErr(''); setSaving(true);
    const r = await sendMerge(s1.id, p1.id);
    setSaving(false);
    if (r.ok) { setDone(r.data); return; }
    const x = mergeRefusal(r);
    if (x.show === 'conflict') return setConflict(x.mergedInto);
    if (x.show === 'gone') { reload(); return; }
    setErr('error');
    if (x.reload) void refreshSession();
  }

  if (conflict !== false) return shell(sub, <Conflict id={String(s1?.id ?? a.id)} to={conflict} unmerge={false} reload={reload} />,
    <div className="dialog-foot"><Link className="btn btn-secondary" href={back}>Renunță</Link>
      <button type="button" className="btn btn-primary" disabled><Icon id="i-fuzionata" />Unește</button></div>);

  if (done && p1 && s1) return shell(sub,
    <div className="result"><div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />#{s1.id} a fost unită cu #{p1.id}</div>
      <p>#{p1.id} are acum {persoane(e!.votes)}, {comentarii(e!.comments)} și {urmaritori(e!.followers)}. Urmăritorii lui #{s1.id} primesc emailul grupat.</p></div>
      <div className="merged" role="note"><Icon id="i-fuzionata" size="lg" /><div><strong>Pe #{s1.id} apare acum: „Această sesizare a fost unită cu #{p1.id}”</strong>
        <span className="hint">ca în DS-002, starea Fuzionată.</span></div></div>
      <div className="btns"><Link className="btn btn-primary" href={`/issues/${p1.id}`}>Vezi #{p1.id}<Icon id="i-chevron" /></Link>
        <Link className="btn btn-secondary" href={`/issues/${s1.id}`}>Vezi #{s1.id} (fuzionată)</Link>
        {fromQueue && <Link className="btn btn-ghost" href={back}><Icon id="i-back" />{backLabel}</Link>}</div></div>);

  const body = (<>
    {err === 'error' && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut uni sesizările</div>
      <p>Nu s-a schimbat nimic și nu s-a trimis niciun email. Verifică-ți conexiunea la internet și încearcă din nou; alegerea ta a rămas.</p></div>}
    <section aria-labelledby="rule-h" className="form"><h2 className="sec" id="rule-h">De ce sunt posibile duplicate</h2>
      <ul className="checks"><li><Icon id="i-rezolvata" /><span>Aceeași categorie: <strong>{a.category}</strong></span></li>
        <li><Icon id="i-rezolvata" /><span>La <strong className="num">{fmt(p.distance)} m</strong> una de alta (sub 50 m)</span></li>
        <li><Icon id="i-rezolvata" /><span>{dayText(new Date(a.reportedAt)) === dayText(new Date(b.reportedAt)) ? `Raportate pe ${dayText(new Date(a.reportedAt))}` : `Raportate pe ${dayText(new Date(a.reportedAt))} și ${dayText(new Date(b.reportedAt))}`} (în ultimele 30 de zile)</span></li></ul></section>
    <fieldset className="choices"><legend>Alege sesizarea principală</legend>
      <p className="hint">Principala rămâne pe hartă, cu statusul și SLA-ul ei. Cealaltă devine „Fuzionată” și trimite la principală.</p>
      <Pick s={a} other={b} chosen={primary === a.id} primary={primary !== null} disabled={saving} onPick={() => { setPrimary(a.id); setErr(''); }} />
      <Pick s={b} other={a} chosen={primary === b.id} primary={primary !== null} disabled={saving} onPick={() => { setPrimary(b.id); setErr(''); }} /></fieldset>
    {p1 && s1 && e ? (
      <section aria-labelledby="eff-h" className="form" aria-live="polite"><h2 className="sec" id="eff-h">Ce se întâmplă după unire</h2><ul className="effects">
        <Effect icon="i-votes" title="Persoane afectate"><Calc sum={votesCalc(p1.votes, s1.votes, e.commonVotes)} total={persoane(e.votes)} />
          <span className="hint">Un cont care a votat pe amândouă se numără o singură dată (raportarea contează ca vot). Niciun vot nu se șterge, deci unirea se poate anula.</span></Effect>
        <Effect icon="i-comment" title="Comentarii"><span>{s1.comments === 0 ? `#${s1.id} nu are comentarii.` : `${s1.comments === 1 ? 'Comentariul' : `Cele ${fmt(s1.comments)} comentarii`} de la #${s1.id} ${s1.comments === 1 ? 'apare' : 'apar'} la #${p1.id}, marcate „din #${s1.id}”.`} #{p1.id} va avea <strong className="num">{fmt(e.comments)}</strong> {e.comments === 1 ? 'comentariu' : 'comentarii'}.</span>
          <span className="hint">Poza lui #{s1.id} apare și ea la #{p1.id}, marcată „din #{s1.id}”.</span></Effect>
        <Effect icon="i-bell" title="Urmăritori"><Calc sum={`${fmt(p1.followers)} + ${fmt(s1.followers)} urmăritori, ${e.commonFollowers === 0 ? 'niciunul comun' : `${fmt(e.commonFollowers)} comun${e.commonFollowers === 1 ? '' : 'i'}`}`} total={`${fmt(e.followers)} la #${p1.id}`} />
          <span className="hint"><Icon id="i-mail" /> Cei {fmt(s1.followers)} urmăritori ai lui #{s1.id} primesc un email: „#{s1.id} a fost unită cu #{p1.id}” (în emailul grupat, DS-014). Urmăritorii lui #{p1.id} nu primesc nimic de la unire, dar primesc de acum schimbările ei de status.</span></Effect>
        <Effect icon="i-clock" title="Istoric"><span>#{s1.id} trece din „{STATUS_NAMES[s1.status]}” în „Fuzionată” și nu mai apare pe hartă; cronologia ei rămâne. #{p1.id} rămâne „{STATUS_NAMES[p1.status]}”, cu SLA-ul ei, și primește în cronologie „Sesizarea #{s1.id} a fost unită cu aceasta”.</span>
          <span className="hint">Poți anula unirea oricând, din cronologia lui #{p1.id}.</span></Effect>
      </ul></section>
    ) : <div className="preview-empty"><Icon id="i-layers" /><span id="pick-h">Alege sesizarea principală ca să vezi ce se întâmplă cu voturile, comentariile, urmăritorii și istoricul, înainte să confirmi.</span></div>}
  </>);
  const cancel = saving ? <a className="btn btn-secondary" aria-disabled="true" tabIndex={-1}>Renunță</a> : <Link className="btn btn-secondary" href={back}>Renunță</Link>;
  const go1 = saving ? <button type="button" className="btn btn-primary" disabled aria-busy="true"><Icon id="i-hourglass" />Se unește…</button>
    : <button type="button" className="btn btn-primary" disabled={!p1} aria-describedby={p1 ? undefined : 'pick-h'} onClick={() => void go()}>
        <Icon id={err === 'error' ? 'i-refresh' : 'i-fuzionata'} />{err === 'error' ? 'Încearcă din nou' : p1 && s1 ? `Unește #${s1.id} cu #${p1.id}` : 'Unește'}</button>;
  return shell(sub, body, <div className="dialog-foot">{cancel}{go1}</div>, saving);
}

function Unmerge({ p, shell, back, backLabel, fromQueue, reload }: Props<UnmergePreview>) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [done, setDone] = useState(false);
  const { secondary: s, primary: pr, primaryAfter: after } = p;
  const to = fromQueue ? back : `/issues/${pr.id}`;
  const sub = <p className="dialog-sub"><span className="mono">#{s.id}</span> unită cu <span className="mono">#{pr.id}</span></p>;

  async function go() {
    if (saving) return;
    setErr(false); setSaving(true);
    const r = await sendMerge(s.id, null);
    setSaving(false);
    if (r.ok) { setDone(true); return; }
    const x = mergeRefusal(r);
    if (x.show === 'conflict' || x.show === 'gone') return setConflict(true);
    setErr(true);
    if (x.show === 'error' && x.reload) void refreshSession();
  }

  if (conflict) return shell(sub, <Conflict id={String(s.id)} to={null} unmerge reload={reload} />, <div className="dialog-foot"><Link className="btn btn-secondary" href={back}>Renunță</Link></div>);
  if (done) return shell(sub,
    <div className="result"><div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Unirea a fost anulată</div>
      <p>#{s.id} e din nou „{STATUS_NAMES[s.status]}”, cu {persoane(s.votes)}, {comentarii(s.comments)} și {urmaritori(s.followers)}. #{pr.id} are din nou {persoane(after.votes)}.</p></div>
      <div className="btns"><Link className="btn btn-primary" href={to}><Icon id="i-back" />{fromQueue ? backLabel : `Înapoi la #${pr.id}`}</Link>
        <Link className="btn btn-secondary" href={`/issues/${s.id}`}>Vezi #{s.id}</Link></div></div>);

  const body = (<>
    {err && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut anula unirea</div>
      <p>Unirea a rămas ca până acum și nu s-a trimis niciun email. Verifică-ți conexiunea la internet și încearcă din nou.</p></div>}
    <div className="merged" role="note"><Icon id="i-fuzionata" size="lg" /><div><strong>#{s.id} e unită cu #{pr.id}</strong>
      <span className="hint">din {dayText(new Date(p.at))}, de Operator</span></div></div>
    <section aria-labelledby="back-h" className="form"><h2 className="sec" id="back-h">Ce se întoarce la #{s.id}, exact cum era</h2><ul className="effects">
      <Effect icon="i-refresh" title="Status"><span className="idrow"><StatusBadge status="fuzionata" /><span aria-hidden="true">→</span><StatusBadge status={s.status} />{s.termen && <SlaBadge termen={s.termen} />}</span>
        <span className="hint">Statusul de dinainte de unire. #{s.id} apare din nou pe hartă și în coada de triaj.</span></Effect>
      <Effect icon="i-votes" title="Voturi"><Calc sum={`${persoane(pr.votes)} la #${pr.id}`} total={`#${pr.id}: ${fmt(after.votes)} · #${s.id}: ${fmt(s.votes)}`} />
        <span className="hint">Fiecare vot rămâne la sesizarea pe care a fost dat; un cont comun se numără din nou la amândouă.</span></Effect>
      <Effect icon="i-comment" title="Comentarii"><span>{s.comments === 0 ? `#${s.id} nu are comentarii.` : `${s.comments === 1 ? 'Comentariul marcat' : 'Comentariile marcate'} „din #${s.id}” se întorc la #${s.id}.`} #{pr.id} rămâne cu {fmt(after.comments)}.</span></Effect>
      <Effect icon="i-bell" title="Urmăritori"><span>Cei {fmt(s.followers)} urmăritori ai lui #{s.id} se întorc la ea și primesc un email: „#{s.id} nu mai e unită cu #{pr.id}”. #{pr.id} rămâne cu {fmt(after.followers)}.</span></Effect>
      <Effect icon="i-clock" title="Istoric"><span>Cronologia ambelor păstrează unirea și adaugă „Unire anulată”, cu data și operatorul.</span>
        <span className="hint">Ce s-a adăugat la #{pr.id} după unire (voturi, comentarii) rămâne la #{pr.id}.</span></Effect>
    </ul></section></>);
  const cancel = saving ? <a className="btn btn-secondary" aria-disabled="true" tabIndex={-1}>Păstrează unirea</a> : <Link className="btn btn-secondary" href={back}>Păstrează unirea</Link>;
  const go1 = saving ? <button type="button" className="btn btn-primary" disabled aria-busy="true"><Icon id="i-hourglass" />Se anulează unirea…</button>
    : <button type="button" className="btn btn-primary" onClick={() => void go()}><Icon id={err ? 'i-refresh' : 'i-undo'} />{err ? 'Încearcă din nou' : 'Anulează unirea'}</button>;
  return shell(sub, body, <div className="dialog-foot">{cancel}{go1}</div>, saving);
}
