// DS-011 · Schimbă statusul (Bucata 11b), built from docs/design/mocks/DS-011.html, at /issues/:id/status (Q-073): a dialog over the
// dimmed screen it came from (?din=DS-004: the queue, otherwise DS-002 of the sesizare; PATTERN-003), drawn as the mock draws it, so
// the page keeps one <h1>. Only the steps allowed from the current status (D-015); a reason to reject or reopen (5–500 characters,
// D-028), a photo to resolve (uploaded first, D-033, D-042 (1)); the followers who get the email (D-032). The refusals: Q-072 (the
// status changed meanwhile), Q-062 (the photo), and "Nu am putut salva statusul" for anything else (client/src/triage.ts).
import './StatusChange.css';
import { NEXT_STATUS, STATUS_NAMES, de, isReopening, needsReason, type SesizareDetail as Detail, type Status, type UploadResult } from '@proiect/shared';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useApi } from '../api';
import { refreshSession, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { NoAccess } from '../components/NoAccess';
import { SlaBadge, StatusBadge } from '../components/Status';
import { photoProblem } from '../report';
import { Link, navigate } from '../router';
import { REASON_MSG, changeRefusal, reasonProblem, sendChange } from '../triage';
import { useDesktop } from '../useDesktop';
import { statusTitle, useTitle } from './useTitle';

const ID = /^[1-9][0-9]{0,8}$/; // the ids the server accepts (D-038)
const fmt = (n: number) => n.toLocaleString('ro-RO');
// A network failure or a 500 on the upload: the words of DS-003 (Q-062)
const UPLOAD_FAILED = 'Nu am putut încărca poza. Verifică-ți conexiunea la internet și încearcă din nou.';

/** POST /api/uploads with the photo as the raw body (D-042 (1)), through XHR for the progress bar, as DS-003. */
function sendPhoto(file: File, onProgress: (pct: number) => void) {
  const xhr = new XMLHttpRequest();
  const done = new Promise<{ ok: true; data: UploadResult } | { ok: false; status: number; message?: string }>(resolve => {
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      let data: unknown;
      try { data = JSON.parse(xhr.responseText); } catch { data = undefined; }
      if (xhr.status === 201) return resolve({ ok: true, data: data as UploadResult });
      const message = (data as { message?: string } | undefined)?.message;
      resolve(message ? { ok: false, status: xhr.status, message } : { ok: false, status: xhr.status });
    };
    xhr.onerror = () => resolve({ ok: false, status: 0 });
    xhr.onabort = () => resolve({ ok: false, status: -1 });
  });
  xhr.open('POST', '/api/uploads');
  xhr.setRequestHeader('content-type', 'application/octet-stream');
  xhr.setRequestHeader('accept', 'application/json');
  xhr.send(file);
  return { done, abort: () => xhr.abort() };
}

/** The step texts of the mock (D-015). */
const STEP_HINT: Record<Status, (reopening: boolean) => string> = {
  'confirmata': r => r ? 'Problema a reapărut sau sesizarea a fost închisă din greșeală. Revine în coada de triaj, iar SLA-ul pornește din nou de la data redeschiderii.'
    : 'Ai verificat că problema există și e în cartier.',
  'in-lucru': () => 'Echipa de intervenție a preluat lucrarea.',
  'rezolvata': () => 'Problema e rezolvată. Adaugă o poză de la fața locului.',
  'respinsa': () => 'Sesizarea nu poate fi rezolvată sau nu e o problemă reală. Scrie motivul.',
  'noua': () => '', 'fuzionata': () => '',
};

export function StatusChange({ rawId, search }: { rawId: string; search: string }) {
  useTitle(statusTitle(rawId), true);
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const staff = !!user && user.role !== 'cetatean'; // D-022
  const valid = ID.test(rawId);
  const fromQueue = new URLSearchParams(search).get('din') === 'DS-004';
  const { load, retry, refresh } = useApi<Detail>(staff && valid ? `/api/sesizari/${rawId}` : null);
  // Back where it came from: the queue with its filters (state.back), or the sesizare
  const back = fromQueue ? (history.state as { back?: string } | null)?.back ?? '/operator/triage' : `/issues/${rawId}`;
  const backLabel = fromQueue ? 'Înapoi la coada de triaj' : 'Înapoi la sesizare';
  const root = `app ds-011 ${desktop ? 'is-desktop' : 'is-phone'}`;
  // An id that is no sesizare goes to DS-002, which says "Nu am găsit sesizarea" (Q-052)
  const gone = staff && (!valid || load.status === 'notfound');
  useEffect(() => { if (gone) navigate(`/issues/${encodeURIComponent(rawId)}`, { replace: true }); }, [gone, rawId]);

  if (user !== undefined && !staff) return (
    <div className={root}><AppBar desktop={desktop} brandH1={false} /><main className="page"><NoAccess /></main></div>
  );
  if (gone) return null;

  const i = load.status === 'ok' ? load.data : null;
  const close = <Link className="btn btn-ghost btn-icon" href={back} aria-label={`Închide și ${backLabel.toLowerCase()}`}><Icon id="i-x" /></Link>;
  let dialog: ReactNode;
  if (user === undefined || load.status === 'loading') dialog = (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t" aria-busy="true">
      <div className="dialog-head"><div><h1 className="dialog-title" id="dlg-t">Schimbă statusul</h1><span className="sk w-70" /></div>{close}</div>
      <div className="dialog-body"><div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizarea…</div>
        <span className="sk w-30" /><div className="sk-block sk-choice" /><div className="sk-block sk-choice" /></div></div>
  );
  else if (!i) dialog = (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t">
      <div className="dialog-head"><div><h1 className="dialog-title" id="dlg-t">Schimbă statusul</h1></div>{close}</div>
      <div className="dialog-body"><div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizarea #{rawId}</div>
        <p>Verifică-ți conexiunea la internet și încearcă din nou. Dacă problema continuă, revino peste câteva minute.</p>
        <button type="button" className="btn btn-secondary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></div></div></div>
  );
  // keyed by status: after "Reîncarcă" the form starts again from the status the sesizare has now
  else dialog = <Form key={i.status} i={i} back={back} backLabel={backLabel} fromQueue={fromQueue} close={close} reload={refresh} />;

  return (
    <div className={root}>
      <Behind desktop={desktop} fromQueue={fromQueue} i={i} />
      <main>{dialog}</main>
    </div>
  );
}

/** The screen it came from, dimmed and inert (shared.js → dialogBackdrop). */
function Behind({ desktop, fromQueue, i }: { desktop: boolean; fromQueue: boolean; i: Detail | null }) {
  const card = (k: number) => <div key={k} className="sk-card"><span className="thumb" /><div className="sk-lines">
    <span className="sk w-30" /><span className="sk w-85" /><span className="sk w-55" /></div></div>;
  return (<>
    <div className="behind" aria-hidden="true" inert>
      <AppBar desktop={desktop} brandH1={false} current={fromQueue ? 'DS-004' : undefined} />
      {fromQueue ? <div className="ghost"><div className="ghost-h">Coada de triaj</div>{[0, 1, 2, 3].map(card)}</div>
        : <div className="ghost">{i && <><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /><div className="ghost-h">{i.title}</div></>}
            <span className="sk w-100 sk-tall" /><span className="sk w-70" /><span className="sk w-90" /></div>}
    </div>
    <div className="scrim" />
  </>);
}

type Photo = { state: 'none' } | { state: 'loading'; name: string } | { state: 'done'; name: string; upload: UploadResult };
type Err = '' | 'step' | 'empty' | 'short' | 'long' | 'photo' | 'photo-server' | 'error';

function Form({ i, back, backLabel, fromQueue, close, reload }: { i: Detail; back: string; backLabel: string; fromQueue: boolean; close: ReactNode;
  reload: () => void }) {
  const reopening = isReopening(i.status);
  const steps = NEXT_STATUS[i.status];
  const [next, setNext] = useState<Status | null>(null);
  const [reason, setReason] = useState('');
  const [photo, setPhoto] = useState<Photo>({ state: 'none' });
  const [progress, setProgress] = useState(0);
  const [photoMsg, setPhotoMsg] = useState('');
  const [err, setErr] = useState<Err>('');
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState<Status | null>(null);
  const [saved, setSaved] = useState<Detail | null>(null);
  const uploading = useRef<{ abort: () => void } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => uploading.current?.abort(), []);

  const followers = i.triage?.followers ?? 0;
  const withReason = next !== null && needsReason(i.status, next);

  async function pick(file: File | undefined) {
    if (!file) return;
    setPhotoMsg(''); setErr('');
    const tooLarge = photoProblem(file.size);
    if (tooLarge) { setPhotoMsg(tooLarge); setErr('photo-server'); return; }
    uploading.current?.abort();
    setProgress(0);
    setPhoto({ state: 'loading', name: file.name });
    const up = sendPhoto(file, setProgress);
    uploading.current = up;
    const r = await up.done;
    if (uploading.current !== up) return; // replaced by another photo
    uploading.current = null;
    if (r.ok) return setPhoto({ state: 'done', name: file.name, upload: r.data });
    setPhoto({ state: 'none' });
    if (r.status === -1) return; // "Anulează încărcarea"
    setPhotoMsg(r.message && r.status !== 500 ? r.message : UPLOAD_FAILED); setErr('photo-server');
  }
  const dropPhoto = () => { uploading.current?.abort(); uploading.current = null; setPhoto({ state: 'none' }); };

  async function save() {
    if (saving) return;
    if (!next) return setErr('step');
    if (withReason) { const p = reasonProblem(reason); if (p) { setErr(p); reasonRef.current?.focus(); return; } }
    if (next === 'rezolvata' && photo.state !== 'done') return setErr('photo');
    setErr(''); setSaving(true);
    const r = await sendChange(i.id, { from: i.status, to: next, ...(withReason ? { reason: reason.trim() } : {}),
      ...(next === 'rezolvata' && photo.state === 'done' ? { uploadId: photo.upload.id } : {}) });
    setSaving(false);
    if (r.ok) { setSaved(r.data); return; }
    const x = changeRefusal(r);
    if (x.show === 'stale') return setStale(x.current);
    if (x.show === 'reason') return setErr('short');
    if (x.show === 'photo') return setErr('photo');
    if (x.show === 'upload') { setPhoto({ state: 'none' }); setPhotoMsg(x.message ?? UPLOAD_FAILED); return setErr('photo-server'); }
    setErr('error'); // the choices stay (the mock)
    if (x.reload) { reload(); void refreshSession(); }
  }

  const head = (
    <div className="dialog-head"><div><h1 className="dialog-title" id="dlg-t">Schimbă statusul</h1>
      <p className="dialog-sub"><span className="mono">#{i.id}</span> · {i.title}</p>
      <div className="now"><span className="muted">Acum:</span><StatusBadge status={i.status} /><SlaBadge termen={i.termen} /></div></div>{close}</div>
  );

  let body: ReactNode, foot: ReactNode = null;
  if (saved) {
    body = (
      <div className="result"><div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Statusul sesizării #{i.id} e acum „{STATUS_NAMES[saved.status]}”</div>
        <p>{followers ? `Cei ${fmt(followers)} ${de(followers)}urmăritori primesc emailul grupat.` : 'Nimeni nu urmărește sesizarea, așa că nu s-a trimis niciun email.'} Pasul apare în cronologia sesizării.</p></div>
        <div className="btns"><Link className="btn btn-primary" href={back}><Icon id="i-back" />{backLabel}</Link>
          {fromQueue && <Link className="btn btn-secondary" href={`/issues/${i.id}`}>Vezi sesizarea #{i.id}</Link>}</div></div>
    );
  } else if (stale) {
    body = (
      <div className="result"><div className="msg msg-note" role="alert"><div className="msg-title"><Icon id="i-refresh" />Statusul sesizării s-a schimbat între timp</div>
        <p>Altcineva a schimbat statusul cât timp aveai dialogul deschis: acum e <StatusBadge status={stale} />. Pasul ales de tine nu s-a salvat și nu s-a trimis niciun email.</p>
        <p>Reîncarcă sesizarea ca să alegi pasul de la statusul nou.</p></div></div>
    );
    foot = <div className="dialog-foot"><Link className="btn btn-secondary" href={back}>Renunță</Link>
      <button type="button" className="btn btn-primary" onClick={reload}><Icon id="i-refresh" />Reîncarcă</button></div>;
  } else {
    const reasonBad = err === 'empty' || err === 'short' || err === 'long';
    const reasonErr = err === 'empty' ? REASON_MSG.empty(reopening) : err === 'short' ? REASON_MSG.short : err === 'long' ? REASON_MSG.long : '';
    body = (<>
      {err === 'error' && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut salva statusul</div>
        <p>Statusul a rămas „{STATUS_NAMES[i.status]}” și nu s-a trimis niciun email. Verifică-ți conexiunea la internet și încearcă din nou; alegerile tale au rămas.</p></div>}
      {steps.length === 0 ? <p className="hint">Sesizarea e unită cu alta: statusul se schimbă la sesizarea principală.</p> : (
        <fieldset className="choices" aria-describedby={err === 'step' ? 'step-err' : undefined}><legend>{reopening ? 'Redeschide sesizarea' : 'Pasul următor'}</legend>
          {steps.map(st => (
            <label key={st} className="choice"><input type="radio" name="next" value={st} checked={next === st} disabled={saving}
              onChange={() => { setNext(st); setErr(''); }} />
              <span className="choice-body"><StatusBadge status={st} /><span className="hint">{STEP_HINT[st](reopening)}</span></span></label>))}
          {err === 'step' && <p className="field-error" id="step-err"><Icon id="i-alert" />Alege noul status.</p>}
        </fieldset>)}
      {withReason && (
        <div className="form"><label htmlFor="reason">{reopening ? 'Motivul redeschiderii' : 'Motivul respingerii'} (obligatoriu)</label>
          <textarea ref={reasonRef} className="textarea" id="reason" value={reason} disabled={saving} onChange={e => setReason(e.target.value)}
            placeholder={reopening ? 'De ex. problema a reapărut la aceeași adresă' : 'De ex. nu am găsit problema la adresa indicată'}
            aria-invalid={reasonBad || undefined} aria-describedby={reasonBad ? 'reason-err' : 'reason-h'} />
          {reasonBad ? <p className="field-error" id="reason-err"><Icon id="i-alert" />{reasonErr}</p>
            : <p className="hint" id="reason-h">Motivul apare public în cronologia sesizării: între 5 și 500 de caractere.</p>}</div>)}
      {next === 'rezolvata' && <PhotoField photo={photo} progress={progress} err={err} msg={photoMsg} saving={saving} picker={picker}
        onPick={pick} onDrop={dropPhoto} />}
      {next && (followers
        ? <div className="msg msg-note"><div className="msg-title"><Icon id="i-mail" />Urmăritorii primesc un email</div>
            <p><strong className="num">{fmt(followers)}</strong> {followers === 1 ? 'cetățean urmărește' : `${de(followers)}cetățeni urmăresc`} #{i.id} și află că e acum „{STATUS_NAMES[next]}”.</p>
            <p>Emailurile sunt grupate: dacă se schimbă mai multe statusuri în 5 minute, fiecare urmăritor primește un singur email cu toate (până la 10 schimbări).</p></div>
        : <div className="msg msg-note"><div className="msg-title"><Icon id="i-mail" />Nu se trimite niciun email</div><p>Nimeni nu urmărește încă #{i.id}.</p></div>)}
    </>);
    const label = !next ? 'Schimbă statusul' : reopening ? 'Redeschide sesizarea' : `Schimbă în „${STATUS_NAMES[next]}”`;
    const button = saving ? <button type="button" className="btn btn-primary" disabled aria-busy="true"><Icon id="i-hourglass" />Se salvează…</button>
      : photo.state === 'loading' && next === 'rezolvata' ? <button type="button" className="btn btn-primary" disabled><Icon id="i-hourglass" />Așteaptă încărcarea pozei</button>
      : <button type="button" className="btn btn-primary" onClick={() => void save()}><Icon id={err === 'error' ? 'i-refresh' : 'i-rezolvata'} />{err === 'error' ? 'Încearcă din nou' : label}</button>;
    foot = steps.length ? <div className="dialog-foot">
      {saving ? <a className="btn btn-secondary" aria-disabled="true" tabIndex={-1}>Renunță</a> : <Link className="btn btn-secondary" href={back}>Renunță</Link>}{button}</div> : null;
  }

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t">{head}
      <div className="dialog-body" aria-busy={saving || undefined}>{body}</div>{foot}</div>
  );
}

function PhotoField({ photo, progress, err, msg, saving, picker, onPick, onDrop }: { photo: Photo; progress: number; err: Err; msg: string; saving: boolean;
  picker: RefObject<HTMLInputElement | null>; onPick: (f: File | undefined) => void; onDrop: () => void }) {
  const bad = err === 'photo' || err === 'photo-server';
  const input = <input ref={picker} className="sr-only" type="file" accept="image/jpeg,image/png,image/heic,image/heif" tabIndex={-1} aria-hidden="true"
    onChange={e => { void onPick(e.target.files?.[0]); e.target.value = ''; }} />;
  let box;
  if (photo.state === 'loading') box = (
    <div className="picked" aria-busy="true"><span className="thumb thumb-res"><Icon id="i-camera" /></span>
      <div className="form"><span>{photo.name}</span>
        <div className="progress" role="progressbar" aria-label="Se încarcă poza" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>
        <span className="hint" role="status">Se încarcă poza… {progress}%</span></div>
      <div className="acts"><button type="button" className="btn btn-ghost btn-sm" onClick={onDrop}><Icon id="i-x" />Anulează încărcarea</button></div></div>
  );
  else if (photo.state === 'done') box = (
    <div className="picked"><span className="thumb"><img src={photo.upload.preview} alt="Poza de la rezolvare" width={64} height={64} /></span>
      <div className="form"><span>{photo.name}</span><span className="hint" role="status"><Icon id="i-rezolvata" /> Poza e încărcată.</span></div>
      <div className="acts"><button type="button" className="btn btn-secondary btn-sm" disabled={saving} onClick={() => picker.current?.click()}><Icon id="i-refresh" />Schimbă poza</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={saving} onClick={onDrop}><Icon id="i-x" />Șterge poza</button></div></div>
  );
  else box = (<>
    <div className="drop" aria-invalid={bad || undefined} aria-describedby={bad ? 'photo-err' : undefined}><Icon id="i-camera" size="xl" />
      <span>Poza arată locul după rezolvare.</span>
      <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => picker.current?.click()}><Icon id="i-camera" />Fă o poză sau alege una</button></div>
    {err === 'photo' && <p className="field-error" id="photo-err"><Icon id="i-alert" />Adaugă poza de la rezolvare: fără ea nu poți marca sesizarea ca rezolvată.</p>}
    {err === 'photo-server' && <p className="field-error" id="photo-err"><Icon id="i-alert" />{msg}</p>}
  </>);
  return (
    <div className="form"><span className="label" id="photo-l">Poza de la rezolvare (obligatorie)</span>{input}{box}
      <p className="privacy"><Icon id="i-lock" /><span>Poza se micșorează și se publică fără datele din poză (EXIF, inclusiv locația GPS).</span></p></div>
  );
}
