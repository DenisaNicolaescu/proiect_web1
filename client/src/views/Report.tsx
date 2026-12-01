// DS-003 · Raportează o problemă (Bucata 9b), built from docs/design/mocks/DS-003.html. The photo is uploaded first (D-033, D-042),
// then the sesizare refers to it; the pin is the only source of the location and the Stradă field follows it (D-014, report.ts).
// A Vizitator gets "Intră în cont ca să raportezi"; an unconfirmed account sees the form locked (D-017); an Operator or Admin gets
// no form (D-022). The texts the mock does not draw: Q-060 (minimum lengths), Q-061 (no browser location), Q-062 (the server's refusals).
import './Report.css';
import L from 'leaflet';
import { TEXT_LIMITS, clipChars, subName, zile, type Category, type Duplicate, type Point, type ReportErrorCode, type SesizareDetail, type Subcategory,
  type UploadResult } from '@proiect/shared';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { thumbUrl, useApi } from '../api';
import { authCall, loginHref, refreshSession, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { createMap } from '../components/map';
import { StatusBadge, TermenBadge, statusIcon } from '../components/Status';
import { coordText } from '../format';
import { EMPTY_FORM, FIELD_NAMES, STREET_MSG, commitStreet, duplicatePath, hasData, inArea, missingTitle, movePin, photoProblem, refusalPlace, reportBody,
  shownDuplicates, streetGeo, streets, typeStreet, validate, type FieldKey, type ReportForm } from '../report';
import { Link } from '../router';
import { useDesktop } from '../useDesktop';
import { REPORT_TITLE, sentTitle, useTitle } from './useTitle';

type Refusal = { status: number; code?: ReportErrorCode; message?: string };
type SendError = null | 'network' | 'limit' | { top: string };
const svg = (id: string) => `<svg class="i" aria-hidden="true"><use href="#${id}"/></svg>`;
// A network failure or a 500 on the upload: the words of the mock's send error (Q-062 covers only what the server explains)
const UPLOAD_FAILED = 'Nu am putut încărca poza. Verifică-ți conexiunea la internet și încearcă din nou.';

/** Scrolls a message into view once React has drawn it. */
const reveal = (selector: string) =>
  requestAnimationFrame(() => document.querySelector(selector)?.scrollIntoView({ block: 'nearest' }));

/** POST /api/uploads with the photo as the raw body (D-042 (1)), through XHR for the progress bar of the mock. */
function sendPhoto(file: File, onProgress: (pct: number) => void) {
  const xhr = new XMLHttpRequest();
  const done = new Promise<{ ok: true; data: UploadResult } | ({ ok: false } & Refusal)>(resolve => {
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      let data: unknown;
      try { data = JSON.parse(xhr.responseText); } catch { data = undefined; }
      if (xhr.status === 201) return resolve({ ok: true, data: data as UploadResult });
      const err = (data ?? {}) as { code?: ReportErrorCode; message?: string };
      resolve({ ok: false, status: xhr.status, code: err.code, message: err.message });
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

export function Report() {
  const [sentId, setSentId] = useState<number | null>(null);
  useTitle(sentId === null ? REPORT_TITLE : sentTitle(sentId), true); // Q-058: /report is not indexed
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;

  let content: ReactNode = null;
  if (session.status === 'loading') content = <div className="wrap"><Heading sub="" /></div>; // the one <h1> while the session is asked
  else if (!user) content = <VisitorView />;
  else if (user.role !== 'cetatean') content = <CitizenOnly admin={user.role === 'admin'} />; // D-022: work accounts do not report
  else content = <ReportFormView desktop={desktop} locked={!user.confirmed} onSent={setSentId} />;

  return (
    <div className={`app ds-003 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-003" />
      <main className="page">{content}</main>
    </div>
  );
}

const SUB_CITIZEN = 'Spune-ne ce ai găsit în Cartierul Tineretului. Toate câmpurile sunt obligatorii, în afară de „Raportează anonim”.';

function Heading({ sub, back, children }: { sub: string; back?: ReactNode; children?: ReactNode }) {
  return (
    <div className="top">{back ?? <Link className="btn btn-ghost back" href="/"><Icon id="i-back" />Înapoi la hartă</Link>}
      <h1 className="title">Raportează o problemă</h1>{sub && <p className="hint">{sub}</p>}{children}</div>
  );
}

function VisitorView() {
  return (
    <div className="done"><Heading sub="Cartierul Tineretului, Sibiu." />
      <div className="msg msg-note"><div className="msg-title"><Icon id="i-login" />Intră în cont ca să raportezi</div>
        <p>Ca să trimiți o sesizare ai nevoie de un cont cu emailul confirmat. Așa oprim spamul și numărăm un singur vot de persoană. După ce intri, poți raporta și anonim.</p>
        <div className="btns"><Link className="btn btn-primary" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>
          <Link className="btn btn-ghost" href="/">Înapoi la hartă</Link></div></div>
    </div>
  );
}

function CitizenOnly({ admin }: { admin: boolean }) {
  return (
    <div className="noaccess"><div className="msg msg-empty" role="status"><span className="ico"><Icon id="i-user" size="lg" /></span>
      <h1 className="msg-title">Ca să raportezi, folosește contul tău de cetățean.</h1>
      <p className="muted">Contul de {admin ? 'admin' : 'operator'} e pentru triaj{admin ? ' și administrare' : ''}. Pentru raportare, vot și urmărire folosești un cont separat de cetățean, pe altă adresă de email.</p>
      <div className="btns"><Link className="btn btn-primary" href="/"><Icon id="i-map" />Mergi la hartă</Link></div></div></div>
  );
}

/* ── The form ───────────────────────────────────────────────────────────── */
function ReportFormView({ desktop, locked, onSent }: { desktop: boolean; locked: boolean; onSent: (id: number | null) => void }) {
  const cats = useApi<Category[]>('/api/categories?raportare=1');
  const subs = useApi<Subcategory[]>('/api/subcategories?raportare=1');
  const categories = cats.load.status === 'ok' ? cats.load.data : [];
  const subcategories = subs.load.status === 'ok' ? subs.load.data : [];

  const [f, setF] = useState<ReportForm>(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<SendError>(null);
  const [progress, setProgress] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const [areaRefused, setAreaRefused] = useState(false);
  const [streetRefused, setStreetRefused] = useState('');
  const [locateError, setLocateError] = useState(false);
  const [dupDismissed, setDupDismissed] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [resent, setResent] = useState(false);
  const [done, setDone] = useState<{ detail: SesizareDetail; preview: string } | null>(null);
  const [fitTick, setFitTick] = useState(0); // the map fits again after the photo's or the browser's location
  const uploading = useRef<{ abort: () => void } | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null), gallery = useRef<HTMLInputElement>(null);

  useEffect(() => () => uploading.current?.abort(), []);

  // Errors only after a first "Trimite", and only on the fields still wrong (never over a filled field)
  const errors = submitted ? validate(f) : {};
  const outside = !!f.pin && !inArea(f.pin);
  const category = categories.find(c => c.id === f.categoryId);
  const dupPath = duplicatePath(f);
  const dups = shownDuplicates(dupPath, useApi<{ items: Duplicate[] }>(dupPath).load);

  const update = (next: Partial<ReportForm> | ((x: ReportForm) => ReportForm)) =>
    setF(x => (typeof next === 'function' ? next(x) : { ...x, ...next }));
  const placePin = (p: Point, gps: boolean) => {
    update(x => ({ ...movePin(x, p), gpsUsed: gps, gpsAsk: gps ? false : x.gpsAsk }));
    setAreaRefused(false); setStreetRefused('');
  };

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError('');
    const tooLarge = photoProblem(file.size);
    if (tooLarge) return setPhotoError(tooLarge);
    uploading.current?.abort();
    setProgress(0);
    update({ photo: 'loading', upload: null, gpsAsk: false });
    const up = sendPhoto(file, setProgress);
    uploading.current = up;
    const r = await up.done;
    if (uploading.current !== up) return; // replaced by another photo
    uploading.current = null;
    if (r.ok) return update({ photo: 'done', upload: r.data, gpsAsk: r.data.gps !== null });
    update({ photo: 'none', upload: null });
    if (r.status === -1) return; // "Anulează încărcarea"
    setPhotoError(r.message && r.status !== 500 ? r.message : UPLOAD_FAILED);
  }
  const removePhoto = () => {
    uploading.current?.abort(); uploading.current = null;
    update({ photo: 'none', upload: null, gpsAsk: false });
  };

  function locate() {
    setLocateError(false);
    if (!navigator.geolocation) return setLocateError(true);
    navigator.geolocation.getCurrentPosition(
      pos => { placePin({ lat: pos.coords.latitude, lon: pos.coords.longitude }, false); setFitTick(t => t + 1); },
      () => setLocateError(true), { enableHighAccuracy: true, timeout: 15_000 });
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    let form = f;
    if (form.streetText.trim() && !form.street && !form.streetErr) form = commitStreet(form);
    setF(form);
    setSubmitted(true);
    const problems = validate(form);
    if (Object.keys(problems).length) return reveal('.top .msg-error[role="alert"]');
    if (!form.pin || !inArea(form.pin)) return;
    setSending(true); setSendError(null);
    let res: Response | null = null;
    try {
      res = await fetch('/api/sesizari', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(reportBody(form, honeypot.current?.value ?? '')) });
    } catch { res = null; }
    setSending(false);
    if (res?.status === 201) {
      const detail = (await res.json()) as SesizareDetail;
      setDone({ detail, preview: form.upload!.preview });
      onSent(detail.id);
      window.scrollTo(0, 0);
      document.querySelector('.page')?.scrollTo(0, 0);
      return;
    }
    // The message is far from the button on a phone: it comes into view (role="alert" also announces it)
    if (!res || res.status >= 500) { setSendError('network'); return reveal('.top .msg-error[role="alert"]'); }
    const err = (await res.json().catch(() => ({}))) as { code?: ReportErrorCode; message?: string };
    const place = refusalPlace(err.code);
    if (place === 'limit') { setSendError('limit'); return reveal('.top .msg-error[role="alert"]'); }
    if (place === 'photo') {
      if (err.code === 'upload_invalid') update({ photo: 'none', upload: null, gpsAsk: false });
      setPhotoError(err.message ?? UPLOAD_FAILED);
      return reveal('#e-photo-server');
    }
    if (place === 'area') { setAreaRefused(true); return reveal('#f-pin'); }
    if (place === 'street') {
      setStreetRefused(err.code === 'street_invalid' ? STREET_MSG.none : err.message ?? STREET_MSG.none);
      return reveal('#f-street');
    }
    if (res.status === 403 && err.code === 'not_confirmed') void refreshSession();
    setSendError({ top: err.message ?? 'Nu am putut trimite sesizarea. Încearcă din nou.' });
    reveal('.top .msg-error[role="alert"]');
  }

  async function resend() {
    const r = await authCall('/confirm/resend');
    if (r.ok || r.status === 429) setResent(true);
    else if (r.status === 403) void refreshSession(); // confirmed meanwhile: the form opens
  }

  const again = () => {
    setF(EMPTY_FORM); setSubmitted(false); setSendError(null); setPhotoError(''); setAreaRefused(false); setStreetRefused('');
    setLocateError(false); setDupDismissed(false); setConfirmLeave(false); setDone(null); onSent(null);
  };

  // Leaving a form with data asks first (DESIGN.md: destructive actions ask for confirmation)
  const leave = (e: MouseEvent) => {
    if (!hasData(f) || confirmLeave) return;
    e.preventDefault();
    setConfirmLeave(true);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="alertdialog"] button')?.focus());
  };

  if (done) return <SuccessView detail={done.detail} preview={done.preview} onAgain={again} />;

  const missing = Object.keys(errors) as FieldKey[];
  const focusField = (id: string) => (e: MouseEvent) => { e.preventDefault(); document.getElementById(id)?.focus(); };
  const err = (key: FieldKey) => errors[key] ? <p className="field-error" id={`e-${key}`}><Icon id="i-alert" />{errors[key]}</p> : null;
  const inv = (key: FieldKey) => errors[key] ? { 'aria-invalid': true, 'aria-describedby': `e-${key}` } as const : {};

  const banners = (
    <>
      {confirmLeave && (
        <div className="msg msg-note" role="alertdialog" aria-labelledby="lv-h"><div className="msg-title" id="lv-h"><Icon id="i-alert" />Renunți la sesizare?</div>
          <p>Ce ai completat până acum se pierde.</p>
          <div className="btns"><button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmLeave(false)}>Continuă raportarea</button>
            <Link className="btn btn-ghost btn-sm" href="/">Da, renunț</Link></div></div>
      )}
      {missing.length > 0 && (
        <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{missingTitle(missing.length)}</div>
          <ul className="err-list">{missing.map(k => <li key={k}><a href={`#f-${k}`} onClick={focusField(`f-${k}`)}>{FIELD_NAMES[k]}</a></li>)}</ul></div>
      )}
      {sendError === 'network' && (
        <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut trimite sesizarea</div>
          <p>Ce ai completat a rămas aici. Verifică-ți conexiunea la internet și încearcă din nou.</p>
          <div className="btns"><button type="button" className="btn btn-secondary btn-sm" onClick={() => void submit()}><Icon id="i-refresh" />Încearcă din nou</button></div></div>
      )}
      {sendError === 'limit' && (
        <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Ai trimis prea multe sesizări într-un timp scurt</div>
          <p>Poți trimite cel mult 5 sesizări în 10 minute. Ce ai completat rămâne aici; încearcă din nou peste câteva minute.</p></div>
      )}
      {sendError && typeof sendError === 'object' && (
        <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{sendError.top}</div></div>
      )}
    </>
  );

  const verify = resent ? (
    <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Ți-am trimis din nou emailul</div><p>Deschide linkul din email, apoi revino aici.</p></div>
  ) : (
    <div className="msg msg-note"><div className="msg-title"><Icon id="i-mail" />Verifică-ți emailul ca să poți raporta</div>
      <p>Ți-am trimis un link de confirmare când ți-ai făcut contul. Până îl deschizi, nu poți raporta, vota, comenta sau urmări sesizări.</p>
      <div className="btns"><button type="button" className="btn btn-secondary btn-sm" onClick={() => void resend()}><Icon id="i-refresh" />Retrimite emailul</button></div></div>
  );

  /* Step 1 · the photo */
  const photoInputs = (
    <>
      <input ref={camera} id="f-photo-camera" className="file-input" type="file" accept="image/*" capture="environment" tabIndex={-1}
        onChange={e => { void pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={gallery} id="f-photo-gallery" className="file-input" type="file" accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif" tabIndex={-1}
        onChange={e => { void pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
    </>
  );
  const photoErr = photoError ? <p className="field-error" id="e-photo-server"><Icon id="i-alert" />{photoError}</p> : null;
  let photoBody: ReactNode;
  if (f.photo === 'loading') photoBody = (
    <div className="preview" aria-busy="true"><span className="thumb thumb-ph"><Icon id="i-image" size="lg" /></span>
      <div className="preview-body"><strong role="status">Se încarcă poza… <span className="num">{progress}%</span></strong>
        <div className="progress" role="progressbar" aria-label="Încărcarea pozei" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress}%` }} /></div>
        <p className="hint">Căutăm locul în poză, apoi o micșorăm. Datele din poză (EXIF), inclusiv locația, se șterg înainte de publicare.</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={removePhoto}><Icon id="i-x" />Anulează încărcarea</button></div></div>
  );
  else if (f.photo === 'done' && f.upload) photoBody = (
    <div className="preview"><span className="thumb"><img src={f.upload.preview} alt="Poza ta" width={96} height={96} /></span>
      <div className="preview-body"><strong>Poza ta</strong>
        <p className="exif"><Icon id="i-check-square" /><span>O publicăm micșorată și fără datele din poză (EXIF), inclusiv locația.</span></p>
        <div className="row"><button type="button" className="btn btn-secondary btn-sm" onClick={() => gallery.current?.click()}><Icon id="i-camera" />Schimbă poza</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={removePhoto}><Icon id="i-x" />Șterge poza</button></div></div></div>
  );
  else photoBody = (
    <>
      <div className="drop" id="f-photo" tabIndex={-1} {...inv('photo')} {...(photoError && !errors.photo ? { 'aria-describedby': 'e-photo-server' } : {})}>
        <span className="ico"><Icon id="i-camera" size="lg" /></span>
        <p className="hint">O poză clară ajută operatorul să înțeleagă problema. Dacă poza are locația, ți-o propunem pe hartă.</p>
        <div className="photo-btns" style={{ width: '100%' }}>
          <button type="button" className="btn btn-primary" onClick={() => camera.current?.click()}><Icon id="i-camera" />Fă o poză</button>
          <button type="button" className="btn btn-secondary" onClick={() => gallery.current?.click()}><Icon id="i-image" />Alege din galerie</button></div></div>
      {err('photo')}
    </>
  );
  const photoPanel = (
    <fieldset className="panel"><Step n={1} text="Poza" />{photoInputs}{photoBody}{photoErr}</fieldset>
  );

  /* Step 2 · the place, the street and the reper */
  const gps = f.upload?.gps;
  const gpsAsk = f.gpsAsk && gps ? (
    <div className="msg msg-note" role="status"><div className="msg-title"><Icon id="i-pin" />Am găsit locația din poză, o folosești?</div>
      <p><span className="coords">{coordText(gps.lat, gps.lon)}</span> · {inArea(gps) ? 'în aria cartierului' : 'în afara ariei cartierului'}</p>
      <div className="btns"><button type="button" className="btn btn-primary btn-sm" onClick={() => { placePin(gps, true); setFitTick(t => t + 1); }}>
        <Icon id="i-rezolvata" />Folosește locația din poză</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => update({ gpsAsk: false })}>Nu, aleg pe hartă</button></div></div>
  ) : null;
  const tip = f.streetFocus ? `Atinge pe ${f.streetFocus} locul exact` : f.pin ? 'Trage pinul sau atinge harta ca să-l muți' : 'Atinge harta în locul problemei';
  const locationPanel = (
    <fieldset className="panel" id="f-pin" tabIndex={-1}><Step n={2} text="Locul" />{gpsAsk}
      <div className="map" id="f-map" tabIndex={-1} role="application" aria-label="Harta: atinge harta ca să pui pinul sesizării, în conturul Cartierului Tineretului">
        <PinMap form={f} dups={dups} locked={locked} desktop={desktop} fitTick={fitTick} onPin={p => placePin(p, false)} tip={tip} /></div>
      {f.pin && (
        <div className="row">{outside ? <span className="chip chip-bad"><Icon id="i-x" />În afara ariei</span>
          : <span className="chip chip-ok"><Icon id="i-rezolvata" />În interiorul ariei</span>}<span className="coords">{coordText(f.pin.lat, f.pin.lon)}</span></div>
      )}
      {(outside || areaRefused) && (
        <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Locația selectată este în afara ariei Cartierului Tineretului</div>
          <p>Primim doar sesizări din cartier. Mută pinul în conturul albastru de pe hartă.</p></div>
      )}
      {f.gpsUsed && !outside && <p className="hint" role="status"><Icon id="i-rezolvata" /> Am pus pinul unde a fost făcută poza. Îl poți muta dacă nu e exact.</p>}
      {err('pin')}
      <button type="button" className="btn btn-secondary" onClick={locate}><Icon id="i-target" />Folosește locația mea</button>
      {locateError && <p className="field-error" role="alert"><Icon id="i-alert" />Nu am putut afla locația ta. Atinge harta în locul problemei.</p>}
      <StreetFields f={f} update={update} errors={errors} serverMsg={streetRefused} onTyped={() => setStreetRefused('')} desktop={desktop} />
    </fieldset>
  );

  /* Step 3 · what the problem is */
  const catSubs = subcategories.filter(s => s.categoryId === f.categoryId);
  const pickCategory = (id: number | null) => {
    const own = subcategories.filter(s => s.categoryId === id);
    update({ categoryId: id, subcategoryId: own.length === 1 ? own[0]!.id : null }); // one subcategory: chosen for you
    setDupDismissed(false);
  };
  const detailsPanel = (
    <fieldset className="panel"><Step n={3} text="Ce problemă e" />
      <div className="two">
        <div className="field"><label htmlFor="f-cat">Categorie</label>
          <select className="select" id="f-cat" value={f.categoryId ?? ''} onChange={e => pickCategory(e.target.value ? Number(e.target.value) : null)} {...inv('cat')}>
            <option value="">Alege categoria</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{err('cat')}</div>
        <div className="field"><label htmlFor="f-sub">Subcategorie</label>
          <select className="select" id="f-sub" value={f.subcategoryId ?? ''} disabled={!category}
            onChange={e => update({ subcategoryId: e.target.value ? Number(e.target.value) : null })} {...inv('sub')}>
            {category ? <><option value="">Alege subcategoria</option>{catSubs.map(s => <option key={s.id} value={s.id}>{subName(s.name)}</option>)}</>
              : <option value="">Alege întâi categoria</option>}</select>{err('sub')}</div>
      </div>
      {/* Only a Cetățean fills in this form (D-022), so it says "Termen" (CONTEXT.md) */}
      {category && <p className="termen"><Icon id="i-clock" /><span>Termen: {zile(category.slaDays)} de la trimitere, fără weekenduri și sărbători legale.</span></p>}
      {dups.length > 0 && !dupDismissed && <DuplicateCard dups={dups} onDismiss={() => setDupDismissed(true)} />}
      <div className="field"><label htmlFor="f-title">Titlu</label>
        <input className="input" id="f-title" value={f.title} placeholder="Ex.: Groapă adâncă pe carosabil"
          onChange={e => update({ title: clipChars(e.target.value, TEXT_LIMITS.title[1]) })} {...inv('title')} />{err('title')}</div>
      <div className="field"><label htmlFor="f-desc">Descriere</label>
        <textarea className="textarea" id="f-desc" value={f.description} placeholder="Ce ai văzut, de când e acolo, de ce e periculos"
          onChange={e => update({ description: clipChars(e.target.value, TEXT_LIMITS.description[1]) })} {...inv('desc')} />{err('desc')}</div>
    </fieldset>
  );

  const anonPanel = (
    <div className="panel"><label className="check"><input type="checkbox" id="f-anon" checked={f.anonymous} onChange={e => update({ anonymous: e.target.checked })} />
      <span><strong>Raportează anonim</strong><span className="hint">Pe sesizare apare „Raportată anonim”, iar în liste și exporturi „Cetățean anonim”. Nimeni nu-ți vede numele în aplicație; contul rămâne legat de sesizare doar în baza de date.</span></span></label></div>
  );

  let note: ReactNode = null, blocked = false;
  if (sending) note = <p className="loading-note" role="status"><Icon id="i-hourglass" />Trimitem sesizarea și poza. Nu închide pagina.</p>;
  else if (f.photo === 'loading') { blocked = true; note = <p className="hint">Așteaptă să se încarce poza.</p>; }
  else if (outside) { blocked = true; note = <p className="hint">Mută pinul în aria cartierului ca să poți trimite.</p>; }
  else if (sendError === 'limit') { blocked = true; note = <p className="hint">Poți trimite din nou peste câteva minute.</p>; }
  const submitPanel = (
    <>
      <div className="submit"><p className="hint"><Icon id="i-bell" /> Raportarea contează ca votul tău și urmărești automat sesizarea: primești un email când i se schimbă statusul.</p>{note}
        <div className="btns">
          <button type="submit" className={`btn btn-primary${desktop ? '' : ' btn-block'}`} disabled={sending || blocked} aria-busy={sending || undefined}>
            {sending ? <><Icon id="i-hourglass" />Se trimite sesizarea…</> : <><Icon id="i-send" />Trimite sesizarea</>}</button>
          <Link className={`btn btn-secondary${desktop ? '' : ' btn-block'}`} href="/" onClick={leave}>Anulează</Link></div></div>
      {/* Honeypot (D-006): out of sight and out of the accessibility tree; a person never fills it */}
      <div className="hp" aria-hidden="true"><label>Nu completa acest câmp<input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </>
  );

  const fields = desktop
    ? <><div className="col">{photoPanel}{detailsPanel}{anonPanel}{submitPanel}</div><div className="col side">{locationPanel}</div></>
    : <>{photoPanel}{locationPanel}{detailsPanel}{anonPanel}{submitPanel}</>;
  return (
    <div className="wrap">
      {/* the banners sit in the full-width top, so the desktop grid keeps its two columns */}
      <Heading sub={SUB_CITIZEN} back={<Link className="btn btn-ghost back" href="/" onClick={leave}><Icon id="i-back" />Înapoi la hartă</Link>}>
        {banners}{locked && verify}</Heading>
      <form className={desktop ? '' : 'col'} noValidate style={desktop ? { display: 'contents' } : undefined} onSubmit={e => void submit(e)}>
        {locked ? <fieldset disabled style={{ border: 0, display: 'contents' }}>{fields}</fieldset> : fields}
      </form>
    </div>
  );
}

const Step = ({ n, text }: { n: number; text: string }) =>
  <legend><span className="step"><span className="step-n" aria-hidden="true">{n}</span>{text}</span></legend>;

/** Stradă (a text field with suggestions, D-014) and Reper (optional, free text). */
function StreetFields({ f, update, errors, serverMsg, onTyped, desktop }: {
  f: ReportForm; update: (next: (x: ReportForm) => ReportForm) => void; errors: Partial<Record<FieldKey, string>>; serverMsg: string;
  onTyped: () => void; desktop: boolean }) {
  const [idx, setIdx] = useState(-1);
  const sugs = f.sugOpen ? streets.suggestions(f.streetText) : [];
  const msg = f.streetErr ? STREET_MSG[f.streetErr] : serverMsg || errors.street;
  const described = [msg ? 'e-street' : '', f.street && f.streetAuto ? 'street-auto' : ''].filter(Boolean).join(' ');
  const pick = (name: string) => { update(x => commitStreet({ ...x, streetText: name })); setIdx(-1); };

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); update(x => ({ ...x, sugOpen: true })); setIdx(i => Math.min(i + 1, streets.suggestions(f.streetText).length - 1)); }
    else if (e.key === 'ArrowUp' && sugs.length) { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (sugs.length && idx >= 0) pick(sugs[idx]!); else { update(commitStreet); setIdx(-1); } }
    else if (e.key === 'Escape' && f.sugOpen) { update(x => ({ ...x, sugOpen: false })); setIdx(-1); }
  };

  return (
    <>
      <div className="field"><label htmlFor="f-street">Stradă</label>
        <input className="input" id="f-street" value={f.streetText} placeholder="Ex.: Strada Oslo" autoComplete="off" spellCheck={false} maxLength={100}
          role="combobox" aria-autocomplete="list" aria-expanded={sugs.length > 0} aria-controls="street-list"
          aria-activedescendant={sugs.length && idx >= 0 ? `sug-${idx}` : undefined} aria-invalid={msg ? true : undefined}
          aria-describedby={described || undefined}
          onChange={e => { onTyped(); setIdx(-1); const v = e.target.value; update(x => typeStreet(x, v)); }}
          onKeyDown={keys} onBlur={() => { update(commitStreet); setIdx(-1); }} />
        {sugs.length > 0 && (
          <ul className="sugs" id="street-list" role="listbox" aria-label="Străzi din aria cartierului">
            {sugs.map((n, k) => (
              // mousedown keeps the focus in the field, so it does not leave (and check) before the click
              <li key={n} role="option" id={`sug-${k}`} aria-selected={k === idx} onMouseDown={e => e.preventDefault()} onClick={() => pick(n)}>
                <Icon id="i-pin" />{n}</li>
            ))}
          </ul>
        )}
        {f.street && f.streetAuto && <p className="hint" id="street-auto"><Icon id="i-pin" /> Dedusă din pin. Dacă nu e strada potrivită, scrie alta.</p>}
        {!f.street && f.pin && !inArea(f.pin) && <p className="hint">Mută pinul în aria cartierului; strada se completează singură.</p>}
        {msg && <p className="field-error" id="e-street"><Icon id="i-alert" />{msg}</p>}
      </div>
      {f.streetFocus && (
        <div className="msg msg-note" role="status"><div className="msg-title"><Icon id="i-map" />Atinge pe {f.streetFocus} locul exact</div>
          <p>Am centrat harta pe stradă și am evidențiat-o. Pinul rămâne unde e până atingi harta.</p>
          {!desktop && <div className="btns"><button type="button" className="btn btn-secondary btn-sm"
            onClick={() => { const m = document.getElementById('f-map'); m?.scrollIntoView({ block: 'center' }); m?.focus(); }}><Icon id="i-map" />Mergi la hartă</button></div>}</div>
      )}
      <div className="field"><label htmlFor="f-reper">Reper <span className="muted">(opțional)</span></label>
        <input className="input" id="f-reper" value={f.reper} placeholder="Ex.: în fața nr. 12, intersecția cu Strada Lisabona" autoComplete="off"
          onChange={e => { const v = clipChars(e.target.value, TEXT_LIMITS.reper[1]); update(x => ({ ...x, reper: v })); }} /></div>
    </>
  );
}

/** "Există deja, votează-o" (D-005, the brief). Only a Cetățean reports (D-022), so the card always offers the vote. */
function DuplicateCard({ dups, onDismiss }: { dups: Duplicate[]; onDismiss: () => void }) {
  return (
    <div className="msg msg-note" role="status">
      <div className="msg-title"><Icon id="i-votes" />Există deja, votează-o</div>
      <p>Cineva a raportat aceeași categorie la {dups[0]!.distance} m, în ultimele 30 de zile. Dacă e aceeași problemă, votul tău o ajută mai mult decât o sesizare nouă.</p>
      <ul className="dups">
        {dups.map(x => (
          <li key={x.id} className="dup"><span className="thumb"><img src={thumbUrl(x.id)} alt="" width={56} height={56} /></span>
            <div className="dup-body"><div className="row"><span className="card-id">#{x.id}</span><StatusBadge status={x.status} /></div>
              <span className="dup-title">{x.title}</span>
              <span className="meta"><Icon id="i-pin" /><span className="num">la {x.distance} m · {subName(x.subcategory)} · {x.street}</span></span></div>
            <Link className="btn btn-primary btn-sm" href={`/issues/${x.id}`}><Icon id="i-votes" />Votează-o (#{x.id})</Link></li>
        ))}
      </ul>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>E altă problemă, trimite oricum</button>
    </div>
  );
}

/** The map of the form: tap or drag to place the pin (D-014 (1)), the duplicates' pins, the street typed by hand highlighted (D-014 (7)). */
function PinMap({ form: f, dups, locked, desktop, fitTick, onPin, tip }: {
  form: ReportForm; dups: Duplicate[]; locked: boolean; desktop: boolean; fitTick: number; onPin: (p: Point) => void; tip: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const ref = useRef<{ map: L.Map; area: L.GeoJSON; layer: L.LayerGroup; pin: L.Marker | null } | null>(null);
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    const { map, area } = createMap(slot.current!, { scrollWheelZoom: false });
    const layer = L.layerGroup().addTo(map);
    map.on('click', e => { if (!lockedRef.current) onPinRef.current({ lat: e.latlng.lat, lon: e.latlng.lng }); });
    ref.current = { map, area, layer, pin: null };
    map.fitBounds(area.getBounds(), { padding: [16, 16], animate: false });
    return () => { map.remove(); ref.current = null; };
  }, []);

  useEffect(() => { ref.current?.map.invalidateSize(); }, [desktop]);
  useEffect(() => {
    const m = ref.current?.map;
    if (!m) return;
    if (locked) m.dragging.disable(); else m.dragging.enable();
  }, [locked]);

  // The pin of the new sesizare, draggable
  const pinKey = f.pin ? `${f.pin.lat},${f.pin.lon}` : '';
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.pin?.remove();
    m.pin = null;
    if (!f.pin) return;
    const pin = L.marker([f.pin.lat, f.pin.lon], { draggable: !locked, title: 'Locul sesizării tale', keyboard: false,
      icon: L.divIcon({ className: 'pin-icon', iconSize: [44, 44], // 44 px = --size-touch, in pixels for the Leaflet API
        html: `<span class="pin pin-new" role="img" aria-label="Locul sesizării tale">${svg('i-pin')}</span>` }) }).addTo(m.map);
    pin.on('dragend', () => { const ll = pin.getLatLng(); onPinRef.current({ lat: ll.lat, lon: ll.lng }); });
    m.pin = pin;
  }, [pinKey, locked]);

  // The duplicates' pins (status icon and colour, the name in the label, Q-013) and the street highlight
  const dupKey = dups.map(d => d.id).join(',');
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.layer.clearLayers();
    const street = f.streetFocus ? streetGeo(f.streetFocus) : undefined;
    if (street) L.geoJSON(street, { style: { className: 'street-hl' }, interactive: false }).addTo(m.layer);
    for (const x of dups) L.marker([x.lat, x.lon], { keyboard: false, interactive: false, title: `#${x.id}`,
      icon: L.divIcon({ className: 'pin-icon', iconSize: [44, 44],
        html: `<span class="pin st-${x.status}" role="img" aria-label="Sesizarea #${x.id}">${svg(statusIcon(x.status))}</span>` }) }).addTo(m.layer);
  }, [dupKey, f.streetFocus]);

  // Fit: the street typed by hand; otherwise the area, with the pin when it is outside; again after the photo's or the browser's location
  const outside = !!f.pin && !inArea(f.pin);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const street = f.streetFocus ? streetGeo(f.streetFocus) : undefined;
    if (street) return void m.map.fitBounds(L.geoJSON(street).getBounds(), { padding: [24, 24], maxZoom: 18, animate: false });
    const b = m.area.getBounds();
    if (f.pin && outside) b.extend([f.pin.lat, f.pin.lon]);
    m.map.fitBounds(b, { padding: [16, 16], animate: false });
  }, [f.streetFocus, outside, fitTick, desktop]);

  return (
    <>
      <div className="map-slot" ref={slot} />
      <div className="map-hint" aria-hidden="true">{tip}</div>
      <div className="mapctl"><div className="ctl-stack">
        <button type="button" aria-label="Apropie harta" onClick={() => ref.current?.map.zoomIn()}><Icon id="i-plus" /></button>
        <button type="button" aria-label="Depărtează harta" onClick={() => ref.current?.map.zoomOut()}><Icon id="i-minus" /></button></div></div>
    </>
  );
}

/* ── After sending: the new sesizare (the mock's #25) ────────────────────── */
function SuccessView({ detail: i, preview, onAgain }: { detail: SesizareDetail; preview: string; onAgain: () => void }) {
  return (
    <div className="done">
      <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Mulțumim! Sesizarea ta a ajuns la operator.</div>
        <p>Operatorul o verifică și îi schimbă statusul. Te anunțăm pe email.</p></div>
      <h1 className="title">Sesizarea #{i.id} a fost trimisă</h1>
      <div className="panel"><div className="summary"><span className="thumb"><img src={preview} alt="Poza ta" width={64} height={64} /></span>
        <div className="summary-body"><div className="row"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /></div>
          <span className="summary-title">{i.title}</span>
          <span className="meta"><Icon id="i-tag" /><span>{i.category} · {subName(i.subcategory)}</span></span>
          <span className="meta"><Icon id="i-pin" /><span>{i.street}{i.reper ? ` · ${i.reper}` : ''}</span></span>
          <TermenBadge termen={i.termen} /></div></div></div>
      <div className="btns"><Link className="btn btn-primary" href={`/issues/${i.id}`}>Vezi sesizarea <Icon id="i-chevron" /></Link>
        <button type="button" className="btn btn-secondary" onClick={onAgain}><Icon id="i-plus" />Raportează altă problemă</button>
        <Link className="btn btn-ghost" href="/">Înapoi la hartă</Link></div>
    </div>
  );
}

