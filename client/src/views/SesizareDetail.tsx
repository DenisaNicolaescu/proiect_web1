// DS-002 · Detaliul sesizării (Bucata 6), built from docs/design/mocks/DS-002.html, with the vote, the follow and the comments
// of Bucata 10b: a Vizitator gets "Intră în cont ca să votezi și să comentezi", an unconfirmed account sees them locked (D-017),
// an Operator or Admin sees only the number of people affected and comments (D-022), the author has no vote (Q-016). The
// refusals and failures: Q-065, Q-069 (client/src/engagement.ts). Bucata 11b: the status history in the timeline, each step by
// "Operator" (Q-073), a reopening with its reason; the photo of the last resolution in the gallery (Q-073 (3)); for an Operator or
// Admin the SLA and the "Triaj" panel with "Schimbă statusul" (DS-011). Bucata 12: "Posibile duplicate" and the merge history with
// "Anulează unirea" in that panel (DS-012, Q-071), the banner of a fuzionată sesizare, the merge steps in the timeline, the photo and
// the comments of a merged sesizare marked "Din #N" (D-005). An id with no sesizare shows "Negăsită" (Q-052).
import './SesizareDetail.css';
import L from 'leaflet';
import { STATUS_NAMES, de, isReopening, subName, zile, type Comment, type DuplicateCandidate, type FollowResult, type SesizareDetail as Detail, type StatusChange, type VoteResult } from '@proiect/shared';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { largeUrl, useApi } from '../api';
import { authCall, loginHref, refreshSession, useSession } from '../auth';
import { COMMENT_MSG, NOT_SAVED, commentProblem, engage, refusal } from '../engagement';
import { AppBar } from '../components/AppBar';
import { Toast } from '../components/Toast';
import { Icon } from '../components/Icon';
import { createMap } from '../components/map';
import { SlaBadge, TermenBadge, StatusBadge, statusIcon } from '../components/Status';
import { coordText, dayText, timeText } from '../format';
import { Link } from '../router';
import { useDesktop } from '../useDesktop';
import { detailTitle, useTitle } from './useTitle';

const ID = /^[1-9][0-9]{0,8}$/; // the ids the server accepts (D-038); anything else is not a sesizare

export function SesizareDetail({ rawId }: { rawId: string }) {
  const desktop = useDesktop();
  const valid = ID.test(rawId);
  const { load, retry, refresh } = useApi<Detail>(valid ? `/api/sesizari/${rawId}` : null);
  const status = valid ? load.status : 'notfound';
  useTitle(status === 'notfound' ? 'Sesizare negăsită' : detailTitle(rawId, load.status === 'ok' ? load.data.title : undefined),
    status === 'notfound');
  // "Înapoi la hartă": to the map with the filters it came from (state.back, router.tsx)
  const back = (history.state as { back?: string } | null)?.back ?? '/';
  const backLink = <Link className="btn btn-ghost back" href={back}><Icon id="i-back" />Înapoi la hartă</Link>;

  let content;
  if (status === 'notfound') content = (
    <div className="wrap"><div className="top">{backLink}
      <h1 className="title">{valid ? `Sesizarea #${rawId}` : 'Sesizare negăsită'}</h1>
      <div className="msg msg-empty" role="status"><span className="ico"><Icon id="i-search" size="lg" /></span>
        <div className="msg-title">{valid ? `Nu am găsit sesizarea #${rawId}` : 'Nu am găsit sesizarea'}</div>
        <p className="muted">Poate numărul e greșit sau sesizarea nu există. Pe hartă vezi toate sesizările din Cartierul Tineretului.</p>
        <div className="btns"><Link className="btn btn-primary" href={back}><Icon id="i-map" />Înapoi la hartă</Link></div></div></div></div>
  );
  else if (load.status === 'loading') content = (
    <div className="wrap"><div className="top">{backLink}
      {/* the one <h1> of the view while it loads (registry DS-002); the skeleton stands in for the title */}
      <h1 className="sr-only">Sesizarea #{rawId}</h1>
      <div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizarea…</div></div>
      <div className="contents" aria-busy="true">
        <div className="col"><div className="sk-block sk-photo" /><div className="head"><span className="sk w-30" /><span className="sk sk-tall w-90" /><span className="sk w-60" /></div>
          <div className="panel"><span className="sk w-40" /><span className="sk w-100" /><span className="sk w-80" /><div className="sk-block sk-map" /></div></div>
        <div className="col"><div className="panel"><span className="sk w-50" /><span className="sk w-70" /></div>
          <div className="panel"><span className="sk w-40" /><div className="sk-block sk-btn" /><div className="sk-block sk-btn" /></div></div>
      </div></div>
  );
  else if (load.status === 'error') content = (
    <div className="wrap"><div className="top">{backLink}
      <h1 className="title">Sesizarea #{rawId}</h1>
      <div className="msg msg-error" role="alert">
        <div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizarea #{rawId}</div>
        <p>Verifică-ți conexiunea la internet și încearcă din nou. Dacă problema continuă, revino peste câteva minute.</p>
        <div className="idrow"><button type="button" className="btn btn-secondary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button>
          <Link className="btn btn-ghost" href={back}>Înapoi la hartă</Link></div></div></div></div>
  );
  else if (load.status === 'ok') content = <Loaded data={load.data} desktop={desktop} backLink={backLink} refresh={refresh} />;

  return (
    <div className={`app ds-002 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-002" id={valid ? Number(rawId) : undefined} />
      <main className="page"><Toast />{content}</main>
    </div>
  );
}

/** Who looks at the sesizare, for the panels of the mock's roles; 'loading' while the session is asked. */
type Who = 'loading' | 'vizitator' | 'cetatean' | 'neconfirmat' | 'operator';
type Fail = null | 'vote' | 'follow' | 'comment';

/** The sesizare, with its votes, follow and comments kept here between saves; a new answer of the server replaces them. */
function Loaded({ data, desktop, backLink, refresh }: { data: Detail; desktop: boolean; backLink: ReactNode; refresh: () => void }) {
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const who: Who = user === undefined ? 'loading' : user === null ? 'vizitator' : user.role !== 'cetatean' ? 'operator'
    : user.confirmed ? 'cetatean' : 'neconfirmat';
  const [state, setState] = useState({ votes: data.votes, viewer: data.viewer, comments: data.comments });
  useEffect(() => setState({ votes: data.votes, viewer: data.viewer, comments: data.comments }), [data]);
  const [fail, setFail] = useState<Fail>(null);
  // A refusal the mock has no text for: the sesizare and the session are asked again, so the page shows what is true now (Q-069)
  const reload = () => { refresh(); void refreshSession(); };
  const i: Detail = { ...data, ...state };
  const engaged: Engaged = { i, who, fail, setFail, reload, update: patch => setState(s => ({ ...s, ...patch(s) })) };
  const [photo, setPhoto] = useState(0); // the photo shown in the gallery; the timeline's "Vezi poza de la rezolvare" picks it
  const operator = who === 'operator';
  const showPhoto = (k: number) => { setPhoto(k); document.querySelector('.ds-002 .gallery')?.scrollIntoView({ block: 'nearest' }); };

  const top = <div className="top">{backLink}</div>;
  const gallery = <Gallery i={i} k={photo} pick={setPhoto} />;
  const timeline = <Timeline i={i} operator={operator} showPhoto={showPhoto} />;
  const triage = operator ? <TriagePanel i={i} role={user?.role === 'admin' ? 'Admin' : 'Operator'} /> : null;
  return desktop
    ? <div className="wrap">{top}<div className="col">{gallery}<Head i={i} /><Facts i={i} />{timeline}<Comments e={engaged} /></div>
        <div className="col"><StatusPanel i={i} operator={operator} /><Actions e={engaged} />{triage}</div></div>
    : <div className="wrap">{top}{gallery}<Head i={i} /><StatusPanel i={i} operator={operator} /><Actions e={engaged} />{triage}<Facts i={i} />{timeline}<Comments e={engaged} /></div>;
}

/** The last resolution with its photo: the gallery shows it as "La rezolvare" (Q-073 (3)). */
const lastResolution = (i: Detail) => i.history.filter(c => c.to === 'rezolvata' && c.photo).at(-1);
const changePhoto = (i: Detail, c: StatusChange, size: 'thumb' | 'large') => `/api/sesizari/${i.id}/status/${c.id}/photo/${size}`;

type Kept = Pick<Detail, 'votes' | 'viewer' | 'comments'>;
interface Engaged {
  i: Detail; who: Who; fail: Fail; setFail: (f: Fail) => void; reload: () => void;
  update: (patch: (s: Kept) => Partial<Kept>) => void;
}

// The report time as text, and in <time datetime> for machines (review of PR #6)
const When = ({ i }: { i: Detail }) => {
  const d = new Date(i.reportedAt);
  return <time dateTime={i.reportedAt}>{dayText(d)}, ora {timeText(d)}</time>;
};
const Day = ({ i }: { i: Detail }) => <time dateTime={i.reportedAt}>{dayText(new Date(i.reportedAt))}</time>;

function Gallery({ i, k, pick }: { i: Detail; k: number; pick: (k: number) => void }) {
  const res = lastResolution(i);
  const photos = [{ label: 'La raportare', src: largeUrl(i.id), thumb: `/api/sesizari/${i.id}/photo/thumb`,
    alt: `Fotografia sesizării #${i.id} la raportare: ${i.title}`, caption: <>Fotografie de la raportare · <Day i={i} /></> }];
  if (res) photos.push({ label: 'La rezolvare', src: changePhoto(i, res, 'large'), thumb: changePhoto(i, res, 'thumb'),
    alt: `Fotografia sesizării #${i.id} la rezolvare: ${i.title}`,
    caption: <>Fotografie de la rezolvare · <time dateTime={res.at}>{dayText(new Date(res.at))}</time>, de la operator</> });
  // D-005: the photo of every sesizare merged into this one, marked "Din #N"
  for (const m of i.merges) photos.push({ label: `Din #${m.id}`, src: largeUrl(m.id), thumb: `/api/sesizari/${m.id}/photo/thumb`,
    alt: `Fotografia sesizării #${m.id}, unită cu #${i.id}: ${m.title}`, caption: <>Fotografie din #{m.id}, unită cu această sesizare · <time dateTime={m.at}>{dayText(new Date(m.at))}</time></> });
  const n = Math.min(k, photos.length - 1), p = photos[n]!;
  return (
    <section className="gallery" aria-label="Fotografii">
      <div className="photo-main"><img src={p.src} alt={p.alt} />{photos.length > 1 && <span className="photo-count num">{n + 1} / {photos.length}</span>}</div>
      {photos.length > 1 && <div className="photo-tabs" role="group" aria-label="Fotografii">{photos.map((x, m) => (
        <button key={x.label} type="button" className="tab-thumb" aria-pressed={m === n} onClick={() => pick(m)}>
          <span className="thumb"><img src={x.thumb} alt="" /></span>{x.label}</button>))}</div>}
      <p className="caption">{p.caption}</p>
    </section>
  );
}

function Head({ i }: { i: Detail }) {
  return (
    <div className="head">
      <div className="idrow"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /></div>
      <h1 className="title">{i.title}</h1>
      {i.status === 'fuzionata' && i.mergedInto && (
        <div className="merged" role="note"><Icon id="i-fuzionata" size="lg" /><div><strong>Această sesizare a fost unită cu <Link href={`/issues/${i.mergedInto}`}>#{i.mergedInto}</Link></strong>
          <span className="hint">Voturile, comentariile și urmăritorii ei se văd acolo. Nu mai apare pe hartă.</span></div></div>)}
      <p className="meta">{i.author
        ? <><Icon id="i-user" /><span>Raportată de <strong>{i.author}</strong>{i.viewer?.author ? ' (tu)' : ''} · <When i={i} /></span></>
        : <span><Icon id="i-user-off" /><span>Raportată anonim</span> · <When i={i} /></span>}</p>
    </div>
  );
}

/** The status, since when (the last change, or the report), and the termen; an Operator or Admin sees the SLA (CONTEXT.md). */
function StatusPanel({ i, operator }: { i: Detail; operator: boolean }) {
  return (
    <section className="panel" aria-labelledby="st-h"><h2 className="sec sr-only" id="st-h">Status</h2>
      <div className={`status-now st-${i.status}`}><span className="status-ico"><Icon id={statusIcon(i.status)} size="lg" /></span>
        <div><div className="status-name">{STATUS_NAMES[i.status]}</div>
          <div className="hint">din <time dateTime={i.statusSince}>{dayText(new Date(i.statusSince))}</time></div></div></div>
      {i.termen && (operator && i.triage
        ? <div className="termen"><SlaBadge termen={i.termen} />
            <span className="hint">SLA: {zile(i.triage.slaDays)} pentru {i.category}. Fără weekenduri și sărbători legale.</span></div>
        : <div className="termen"><TermenBadge termen={i.termen} />
            <span className="hint">Termenul se numără în zile lucrătoare, fără weekenduri și sărbători legale.</span></div>)}
    </section>
  );
}

/** The operator panel of the mock (D-022): "Schimbă statusul" opens DS-011, "Posibile duplicate" and "Anulează unirea" open DS-012 (Q-071);
    both come back here. A fuzionată sesizare has no steps of its own (D-015): only the way back to its primary. */
function TriagePanel({ i, role }: { i: Detail; role: 'Operator' | 'Admin' }) {
  const open = i.status === 'noua' || i.status === 'confirmata' || i.status === 'in-lucru';
  return (
    <section className="panel panel-op" aria-labelledby="op-h"><span className="tag"><Icon id="i-triage" />{role}</span><h2 className="sec" id="op-h">Triaj</h2>
      {i.status === 'fuzionata'
        ? <><p className="hint">Statusul se schimbă la sesizarea principală{i.mergedInto ? ` (#${i.mergedInto})` : ''}.</p>
            <Link className="btn btn-secondary btn-block" href={`/issues/${i.id}/unmerge`}><Icon id="i-undo" />Anulează unirea</Link></>
        : <Link className="btn btn-primary btn-block" href={`/issues/${i.id}/status`}><Icon id="i-refresh" />Schimbă statusul</Link>}
      {open && <Duplicates i={i} />}
      {i.merges.length > 0 && (
        <div className="dups"><h3 className="sub">Sesizări unite aici</h3>
          <ul className="dup-list">{i.merges.map(m => (
            <li key={m.id} className="dup"><div className="dup-main"><Link href={`/issues/${m.id}`}><span className="card-id">#{m.id}</span> {m.title}</Link>
              <span className="hint">unită pe <time dateTime={m.at}>{dayText(new Date(m.at))}</time></span></div>
              <Link className="btn btn-ghost btn-sm" href={`/issues/${m.id}/unmerge`} aria-label={`Anulează unirea cu #${m.id}`}><Icon id="i-undo" />Anulează unirea</Link></li>))}</ul></div>)}
    </section>
  );
}

/** "Posibile duplicate": the same category, under 50 m, open, in the last 30 days (D-005, D-030); each opens DS-012 with the pair. */
function Duplicates({ i }: { i: Detail }) {
  const { load, retry } = useApi<{ items: DuplicateCandidate[] }>(`/api/sesizari/${i.id}/duplicates`);
  let body: ReactNode;
  if (load.status === 'loading') body = <span className="sk w-70" />;
  else if (load.status !== 'ok') body = <p className="hint">Nu am putut căuta duplicate. <button type="button" className="btn btn-ghost btn-sm" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></p>;
  else if (!load.data.items.length) body = <p className="hint">Nicio sesizare din aceeași categorie la mai puțin de 50 m, din ultimele 30 de zile.</p>;
  else body = <ul className="dup-list">{load.data.items.map(d => (
    <li key={d.id} className="dup"><div className="dup-main"><Link href={`/issues/${d.id}`}><span className="card-id">#{d.id}</span> {d.title}</Link>
      <span className="hint">{d.street} · la {d.distance} m · {STATUS_NAMES[d.status]}</span></div>
      <Link className="btn btn-secondary btn-sm" href={`/issues/${i.id}/merge?cu=${d.id}`} aria-label={`Unește #${i.id} cu #${d.id}`}><Icon id="i-fuzionata" />Unește</Link></li>))}</ul>;
  return <div className="dups"><h3 className="sub">Posibile duplicate</h3>{body}</div>;
}

const NotSaved = () => (
  <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{NOT_SAVED.title}</div><p>{NOT_SAVED.text}</p></div>
);

function Count({ n, operator = false }: { n: number; operator?: boolean }) {
  if (n === 0) return <div className="count"><span className="muted">{operator ? 'Niciun vot încă.' : 'Niciun vot încă. Spune dacă te afectează și pe tine.'}</span></div>;
  return <div className="count"><strong>{n.toLocaleString('ro-RO')}</strong><span className="muted">{n === 1 ? 'persoană afectată' : `${de(n)}persoane afectate`}</span></div>;
}

/** The vote and the follow (the mock's actions panel, Q-016, D-022); a fuzionată sesizare has no actions of its own (Q-017). */
function Actions({ e }: { e: Engaged }) {
  const { i, who, fail, setFail, reload, update } = e;
  const [busy, setBusy] = useState(false);
  const [limited, setLimited] = useState(false);
  const [unvoted, setUnvoted] = useState(false);
  const [resent, setResent] = useState(false);
  const heading = <h2 className="sec" id="act-h">Te afectează și pe tine?</h2>;

  if (who === 'loading' || i.status === 'fuzionata')
    return <section className="panel" aria-labelledby="act-h">{heading}<Count n={i.votes} /></section>;
  if (who === 'vizitator') return (
    <section className="panel" aria-labelledby="act-h">{heading}<Count n={i.votes} />
      <Link className="btn btn-primary btn-block" href={loginHref('DS-002', i.id)}><Icon id="i-login" />Intră în cont ca să votezi și să comentezi</Link></section>
  );
  // D-022: Operators and Admins neither vote nor follow; they track sesizări from the triage queue
  if (who === 'operator') return (
    <section className="panel" aria-labelledby="act-h"><h2 className="sec" id="act-h">Persoane afectate</h2><Count n={i.votes} operator />
      <p className="hint"><Icon id="i-votes" /> Operatorii și adminii nu votează, ca triajul să nu influențeze prioritatea. Dacă locuiești în cartier, raportează, votează și urmărește din contul tău de cetățean.</p>
      <hr className="divider" />
      <p className="hint"><Icon id="i-triage" /> Urmărești sesizările din <Link href="/operator/triage">coada de triaj</Link>, nu prin email.</p></section>
  );

  const blocked = who === 'neconfirmat';
  const own = !!i.viewer?.author, voted = !!i.viewer?.voted, following = !!i.viewer?.following;

  async function save(kind: 'vote' | 'follow', on: boolean) {
    setBusy(true);
    const r = kind === 'vote' ? await engage<VoteResult>(`/api/sesizari/${i.id}/vote`, on ? 'PUT' : 'DELETE')
      : await engage<FollowResult>(`/api/sesizari/${i.id}/follow`, on ? 'PUT' : 'DELETE');
    setBusy(false);
    if (r.ok) {
      setFail(null);
      if (kind === 'vote') { const v = r.data as VoteResult; setUnvoted(!v.voted); update(s => ({ votes: v.votes, viewer: s.viewer && { ...s.viewer, voted: v.voted } })); }
      else { const f = r.data as FollowResult; update(s => ({ viewer: s.viewer && { ...s.viewer, following: f.following } })); }
      return;
    }
    const x = refusal(r);
    if (x.show === 'limit') { setLimited(true); setFail(null); } else setFail(kind); // the vote or the follow stays as it was (Q-065)
    if (x.reload) reload();
  }

  async function resend() {
    const r = await authCall('/confirm/resend');
    if (r.ok || r.status === 429) setResent(true);
    else if (r.status === 403) void refreshSession(); // confirmed meanwhile: the actions open
  }

  // Q-016: a vote can be withdrawn; the author has no vote button (the report counts as their vote)
  const vote = own ? null : voted
    ? <><button type="button" className="btn btn-secondary btn-toggle btn-block" aria-pressed="true" aria-describedby="vote-h"><Icon id="i-rezolvata" />Ai votat</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy || limited} onClick={() => void save('vote', false)}><Icon id="i-undo" />Retrage votul</button></>
    : <button type="button" className="btn btn-secondary btn-toggle btn-block" aria-pressed="false" disabled={blocked || limited || busy}
        onClick={() => void save('vote', true)}><Icon id={blocked ? 'i-lock' : 'i-votes'} />Mă afectează și pe mine</button>;
  const verify = !blocked ? null : resent
    ? <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Ți-am trimis din nou emailul</div><p>Deschide linkul din email, apoi revino aici.</p></div>
    : <div className="msg msg-note"><div className="msg-title"><Icon id="i-mail" />Verifică-ți emailul ca să poți vota</div>
        <p>Ți-am trimis un link de confirmare când ți-ai făcut contul. Până îl deschizi, nu poți vota, comenta sau urmări sesizări.</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void resend()}><Icon id="i-refresh" />Retrimite emailul</button></div>;
  const rate = limited && !own ? <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Prea multe voturi într-un timp scurt</div>
    <p>Ai votat sau ți-ai retras votul de prea multe ori în ultimele minute. Votul tău nu s-a schimbat; încearcă din nou peste câteva minute.</p></div> : null;
  const thanks = own ? <p className="hint"><Icon id="i-user" /> Ai raportat-o tu, așa că votul tău e deja inclus în număr.</p>
    : voted ? <p className="hint" id="vote-h" role="status">Mulțumim! Ai un singur vot la fiecare sesizare; îl poți retrage oricând.</p>
    : unvoted ? <p className="hint" role="status">Ți-ai retras votul.</p> : <p className="hint">Un singur vot pe cont.</p>;
  return (
    <section className="panel" aria-labelledby="act-h">{heading}{verify}<Count n={i.votes} />
      <div className="act">{vote}{rate}{fail === 'vote' && !own && <NotSaved />}{!blocked && thanks}</div><hr className="divider" />
      <div className="act">
        <button type="button" className="btn btn-secondary btn-toggle btn-block" aria-pressed={following} disabled={blocked || busy}
          onClick={() => void save('follow', !following)}><Icon id={blocked ? 'i-lock' : following ? 'i-rezolvata' : 'i-bell'} />{following ? 'Urmărești' : 'Urmărește'}</button>
        {fail === 'follow' && <NotSaved />}
        <p className="hint">{following ? 'Primești un email când se schimbă statusul.' : 'Urmărește ca să primești un email când se schimbă statusul.'}</p></div>
    </section>
  );
}

/** Text only (Q-004), every comment oldest first (Q-066); a URL stays plain text (Q-068). */
function Comments({ e }: { e: Engaged }) {
  const { i, who, fail, setFail, reload, update } = e;
  const [text, setText] = useState('');
  const [error, setError] = useState<null | keyof typeof COMMENT_MSG>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  if (i.status === 'fuzionata') return null; // its comments are shown on the sesizare it was merged into (D-005, Q-017)
  const canWrite = who === 'cetatean' || who === 'operator';

  async function send(ev: FormEvent) {
    ev.preventDefault();
    if (sending) return;
    setSent(false);
    const problem = commentProblem(text);
    if (problem) { setError(problem); field.current?.focus(); return; }
    setSending(true);
    const r = await engage<Comment>(`/api/sesizari/${i.id}/comments`, 'POST', { text: text.trim(), website: honeypot.current?.value ?? '' });
    setSending(false);
    if (r.ok) { update(s => ({ comments: [...s.comments, r.data] })); setText(''); setError(null); setFail(null); setSent(true); return; }
    const x = refusal(r); // the text stays in the field (Q-065)
    if (x.show === 'limit') { setError('limit'); setFail(null); } else { setError(null); setFail('comment'); }
    if (x.reload) reload();
  }

  const invalid = error === 'empty' || error === 'long';
  let form;
  if (who === 'loading') form = null;
  else if (who === 'vizitator') form = <p className="hint"><Link href={loginHref('DS-002', i.id)}>Intră în cont</Link> ca să votezi și să comentezi.</p>;
  else if (who === 'neconfirmat') form = <p className="hint"><Icon id="i-lock" /> Confirmă-ți emailul ca să poți comenta.</p>;
  else form = (
    <form className="form" onSubmit={ev => void send(ev)} noValidate>
      <label htmlFor="c-text">Comentariul tău</label>
      <textarea ref={field} className="textarea" id="c-text" name="text" placeholder="Scrie ce ai observat" value={text} onChange={ev => setText(ev.target.value)}
        aria-invalid={invalid || undefined} aria-describedby={error ? 'c-err' : undefined} />
      {error ? <p className="field-error" id="c-err"><Icon id="i-alert" />{COMMENT_MSG[error]}</p> : <p className="hint">Doar text.</p>}
      {fail === 'comment' && <NotSaved />}
      {sent && <p className="hint" role="status">Comentariul tău a fost publicat.</p>}
      <button type="submit" className="btn btn-primary" disabled={sending} aria-busy={sending || undefined}><Icon id="i-send" />Trimite comentariul</button>
      {/* Honeypot (D-006, Q-066): out of sight and out of the accessibility tree; a person never fills it */}
      <div className="hp" aria-hidden="true"><label>Nu completa acest câmp<input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </form>
  );
  return (
    <section className="panel" aria-labelledby="c-h"><h2 className="sec" id="c-h">Comentarii <span className="muted num">({i.comments.length})</span></h2>
      {i.comments.length
        ? <ol className="comments">{i.comments.map(c => (
            <li key={c.id} className="comment"><span className="avatar" aria-hidden="true"><Icon id={c.byOperator ? 'i-triage' : 'i-user'} /></span><div>
              <div className="comment-head"><strong>{c.author}</strong>{c.from && <span className="role-tag">din #{c.from}</span>}<span className="hint"><time dateTime={c.createdAt}>{dayText(new Date(c.createdAt))}</time></span></div>
              <p>{c.text}</p></div></li>))}</ol>
        : <div className="msg msg-empty"><span className="ico"><Icon id="i-comment" size="lg" /></span><div className="msg-title">Niciun comentariu încă</div>
            <p className="muted">{canWrite ? 'Aici apar comentariile vecinilor și ale operatorului. Scrie primul comentariu.' : 'Aici apar comentariile vecinilor și ale operatorului.'}</p></div>}
      {form}
    </section>
  );
}

function Facts({ i }: { i: Detail }) {
  return (
    <section className="panel" aria-labelledby="desc-h"><h2 className="sec" id="desc-h">Descriere</h2><p className="desc">{i.description}</p>
      <dl className="facts">
        <div className="fact"><Icon id="i-tag" /><div><dt>Categorie</dt><dd>{i.category}</dd></div></div>
        <div className="fact"><Icon id="i-layers" /><div><dt>Subcategorie</dt><dd>{subName(i.subcategory)}</dd></div></div>
        <div className="fact"><Icon id="i-pin" /><div><dt>Adresă</dt><dd>{i.street}, Cartierul Tineretului, Sibiu</dd>
          {i.reper && <dd>Reper: {i.reper}</dd>}
          <dd className="hint mono">{coordText(i.lat, i.lon)}</dd></div></div>
      </dl>
      <MiniMap i={i} />
    </section>
  );
}

// Light in both themes, not interactive: the area and the pin of this sesizare (the mock's mini map)
function MiniMap({ i }: { i: Detail }) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { map, area } = createMap(slot.current!, { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false,
      keyboard: false, touchZoom: false });
    L.marker([i.lat, i.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'pin-icon', iconSize: [44, 44],
      html: `<span class="pin st-${i.status}"><svg class="i" aria-hidden="true"><use href="#${statusIcon(i.status)}"/></svg></span>` }) }).addTo(map);
    map.fitBounds(area.getBounds(), { padding: [12, 12], animate: false });
    return () => { map.remove(); };
  }, [i.lat, i.lon, i.status]);
  return <div className="minimap" role="img" aria-label={`Harta: locul sesizării #${i.id} în aria Cartierului Tineretului`}><div className="mini-slot" ref={slot} /></div>;
}

/** The report, then every status change, oldest first; each step by "Operator", without a name (Q-073 (2)). A reopening (D-015) shows
    "Redeschisă" with its reason; each resolution keeps its own photo (Q-073 (3)). */
function Timeline({ i, operator, showPhoto }: { i: Detail; operator: boolean; showPhoto: (k: number) => void }) {
  const last = lastResolution(i);
  return (
    <section className="panel" aria-labelledby="tl-h"><h2 className="sec" id="tl-h">Cronologie</h2>
      <ol className="tl"><li><span className="status-ico st-noua"><Icon id="i-noua" /></span><div className="tl-body">
        <span className="tl-head"><span className="tl-title">Sesizare trimisă</span></span>
        <span className="hint">{i.author ? `de ${i.author}` : 'Trimisă anonim'} · <When i={i} /></span></div></li>
        {i.history.map(c => {
          const reopen = isReopening(c.from);
          const at = new Date(c.at);
          if (c.merge) return <MergeStep key={c.id} i={i} c={c} />;
          return (
            <li key={c.id}><span className={`status-ico st-${c.to}`}><Icon id={reopen ? 'i-undo' : statusIcon(c.to)} /></span><div className="tl-body">
              <span className="tl-head"><span className="tl-title">{reopen ? 'Redeschisă' : STATUS_NAMES[c.to]}</span></span>
              <span className="hint">de Operator · <time dateTime={c.at}>{dayText(at)}, ora {timeText(at)}</time></span>
              {reopen && <span className="hint">Revine la „{STATUS_NAMES[c.to]}”. {operator ? 'SLA-ul' : 'Termenul'} pornește din nou de la această dată.</span>}
              {c.reason && <div className={`tl-reason${reopen ? ' is-reopen' : ''}`}><strong>{reopen ? 'Motivul redeschiderii' : 'Motivul respingerii'}:</strong> {c.reason}</div>}
              {c.photo && <div className="tl-photo"><span className="thumb"><img src={changePhoto(i, c, 'thumb')} alt="" /></span>
                {c.id === last?.id
                  ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => showPhoto(1)}>Vezi poza de la rezolvare</button>
                  : <a className="btn btn-ghost btn-sm" href={changePhoto(i, c, 'large')} target="_blank" rel="noopener">Vezi poza de la rezolvare</a>}</div>}
            </div></li>
          );
        })}</ol>
    </section>
  );
}

/** A merge or unmerge in the timeline (D-015): of this sesizare as the secondary, or of one merged into it as the primary. Both
    timelines keep the merge and add "Unire anulată" (DS-002 mock). */
function MergeStep({ i, c }: { i: Detail; c: StatusChange }) {
  const m = c.merge!, undone = c.from === 'fuzionata', at = new Date(c.at);
  const [title, line] = i.id === m.secondary
    ? undone ? ['Unire anulată', `Nu mai e unită cu #${m.primary}; revine la „${STATUS_NAMES[c.to]}”.`] : [`Unită cu #${m.primary}`, `Statusul se schimbă la #${m.primary}.`]
    : undone ? ['Unire anulată', `#${m.secondary} nu mai e unită cu această sesizare.`] : [`Unită cu #${m.secondary}`, `#${m.secondary} a fost unită cu această sesizare.`];
  return (
    <li><span className={`status-ico st-${undone ? c.to : 'fuzionata'}`}><Icon id={undone ? 'i-undo' : 'i-fuzionata'} /></span><div className="tl-body">
      <span className="tl-head"><span className="tl-title">{title}</span></span>
      <span className="hint">de Operator · <time dateTime={c.at}>{dayText(at)}, ora {timeText(at)}</time></span>
      <span className="hint">{line}</span></div></li>
  );
}
