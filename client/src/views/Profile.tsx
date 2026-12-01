// DS-010 · Profil și notificări (Bucata 14), built from docs/design/mocks/DS-010.html: /me/profile. The name (D-028), the email as text
// (a confirmed address does not change, D-018; an unconfirmed one resends and changes through DS-007, D-017), the password (D-016: the
// wrong current one counts toward the sign-in limit, Q-035; the other sessions end, D-029), the switch for notification emails (D-019: the
// follows stay; none for an Operator or Admin, D-022) and "Ieși din cont" (Q-036). A vizitator is sent to DS-007 (PATTERN-004).
import './Auth.css';
import './Profile.css';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { COMMON_PASSWORD, PASSWORD_HINT, SIGNED_OUT, authCall, loginHref, nameProblem, passwordProblem, setUser, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { AuthField } from '../components/AuthField';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { Link, navigate } from '../router';
import { NOTIFY_OFF, NOTIFY_ON } from '../profile';
import { useDesktop } from '../useDesktop';
import { PROFILE_TITLE, useTitle } from './useTitle';

const ok = (title: string, text?: string) => <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />{title}</div>{text && <p>{text}</p>}</div>;
const bad = (title: string, ...text: ReactNode[]) => <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{title}</div>{text.map((t, i) => <p key={i}>{t}</p>)}</div>;
const busyBtn = (label: string) => <button type="button" className="btn btn-primary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />{label}</button>;
const RESEND_MS = 60_000; // D-016

export function Profile() {
  useTitle(PROFILE_TITLE, true);
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const citizen = user?.role === 'cetatean';

  const [name, setName] = useState('');
  const [nameErr, setNameErr] = useState<ReactNode>(null);
  const [nameState, setNameState] = useState<'' | 'busy' | 'saved' | 'error'>('');
  const [current, setCurrent] = useState('');
  const [fresh, setFresh] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwErr, setPwErr] = useState<{ current?: ReactNode; fresh?: ReactNode }>({});
  const [pwState, setPwState] = useState<'' | 'busy' | 'ok' | 'locked' | 'error'>('');
  const [notify, setNotify] = useState<boolean | null>(null);
  const [notifyMsg, setNotifyMsg] = useState('');
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  useEffect(() => { if (user) setName(n => n || user.name); }, [user]);
  useEffect(() => { // a vizitator goes to sign-in and comes back here (PATTERN-004)
    if (user === null) navigate(loginHref('DS-010'), { replace: true });
  }, [user]);
  useEffect(() => {
    if (!citizen || !user?.confirmed) return;
    void authCall<{ notify: boolean }>('/profile', undefined, 'GET').then(r => { if (r.ok) setNotify(r.data.notify); });
  }, [citizen, user?.confirmed]);
  useEffect(() => {
    if (!resent) return;
    const t = window.setTimeout(() => setResent(false), RESEND_MS);
    return () => clearTimeout(t);
  }, [resent]);

  const head = <AppBar desktop={desktop} brandH1={false} current="DS-010" />;
  const shell = (inner: ReactNode) => (
    <div className={`app ds-010 ${desktop ? 'is-desktop' : 'is-phone'}`}>{head}<main className="page"><div className="auth profile">{inner}</div></main></div>
  );

  if (user === undefined) return shell(<>
    <h1 className="auth-title">Contul meu</h1>
    <p className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă profilul…</p>
    {[1, 2, 3].map(i => <div key={i} className="auth-card" aria-hidden="true"><span className="sk" style={{ width: '40%', height: 'var(--space-4)' }} />
      <span className="sk" style={{ width: '100%', height: 'var(--size-touch)' }} /><span className="sk" style={{ width: '70%' }} /></div>)}
  </>);
  if (user === null) return shell(<div className="auth-card" role="status"><span className="auth-ico"><Icon id="i-login" size="lg" /></span>
    <h1 className="auth-title">Intră în cont ca să-ți vezi profilul</h1><p className="auth-sub">Te ducem la intrarea în cont, iar apoi te întorci aici.</p>
    <Link className="btn btn-primary btn-block" href={loginHref('DS-010')}><Icon id="i-login" />Intră în cont</Link></div>);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    const p = nameProblem(name);
    if (p) { setNameState(''); return setNameErr(p); }
    setNameErr(null); setNameState('busy');
    const r = await authCall<{ user: NonNullable<typeof user> }>('/profile', { name });
    if (r.ok) { setUser(r.data.user); setName(r.data.user.name); return setNameState('saved'); }
    if (r.code === 'name' && r.message) { setNameState(''); return setNameErr(r.message); }
    setNameState('error');
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    const errs: typeof pwErr = {};
    if (!current) errs.current = 'Scrie parola actuală.';
    const p = passwordProblem(fresh);
    if (p) errs.fresh = p;
    setPwErr(errs);
    if (errs.current || errs.fresh) return setPwState('');
    setPwState('busy');
    const r = await authCall('/password', { current, password: fresh });
    if (r.ok) { setCurrent(''); setFresh(''); return setPwState('ok'); }
    if (r.status === 429) { setCurrent(''); setFresh(''); return setPwState('locked'); }
    if (r.status === 401 && r.code === 'wrong_credentials') { setCurrent(''); setPwState(''); return setPwErr({ current: <>Parola actuală nu e corectă. Dacă nu o mai știi, <Link href="/auth/reset-password?din=DS-010">alege una nouă</Link>. După 5 încercări greșite în 10 minute, va trebui să aștepți 10 minute.</> }); }
    if (r.code === 'password_common') { setPwState(''); return setPwErr({ fresh: COMMON_PASSWORD }); }
    if (r.code === 'password_short') { setPwState(''); return setPwErr({ fresh: passwordProblem(fresh) }); }
    setPwState('error');
  }

  async function toggle() {
    if (notify === null || notifyBusy) return;
    setNotifyBusy(true);
    const r = await authCall<{ notify: boolean }>('/notify', { notify: !notify });
    setNotifyBusy(false);
    if (!r.ok) return setNotifyMsg('Nu am putut salva. Verifică-ți conexiunea la internet și încearcă din nou.');
    setNotify(r.data.notify);
    setNotifyMsg(r.data.notify ? NOTIFY_ON : NOTIFY_OFF);
  }

  async function resend() {
    setResendBusy(true);
    const r = await authCall('/confirm/resend');
    setResendBusy(false);
    if (r.ok) setResent(true);
  }

  async function signOut() {
    await authCall('/logout');
    setUser(null);
    navigate('/', { toast: SIGNED_OUT });
  }

  const unconfirmed = !user.confirmed;
  const locked = pwState === 'locked';
  const busy = (k: string) => k === 'name' ? nameState === 'busy' : pwState === 'busy';

  const nameCard = (
    <section className="auth-card" aria-labelledby="name-h"><h2 className="sec-title" id="name-h">Numele tău</h2>
      <form className="auth-form" noValidate onSubmit={saveName} aria-busy={busy('name') || undefined}>
        <AuthField id="name" label="Nume" auto="name" value={name} onChange={v => { setName(v); setNameState(''); }} disabled={busy('name')} maxLength={200} error={nameErr}
          hint="Apare la sesizările și comentariile tale. Poți folosi doar prenumele și inițiala, de ex. „Ana P.”. Poți raporta și anonim." />
        {nameState === 'error' && bad('Nu am putut salva numele', 'Verifică-ți conexiunea la internet și încearcă din nou. Numele scris a rămas în câmp.')}
        {nameState === 'saved' && ok('Am salvat numele', 'De acum apare așa la sesizările și comentariile tale.')}
        {busy('name') ? busyBtn('Se salvează…')
          : <button type="submit" className="btn btn-primary btn-block"><Icon id={nameState === 'error' ? 'i-refresh' : 'i-rezolvata'} />{nameState === 'error' ? 'Încearcă din nou' : 'Salvează numele'}</button>}
      </form></section>
  );

  const emailCard = (
    <section className="auth-card" aria-labelledby="email-h"><h2 className="sec-title" id="email-h">Email</h2>
      {unconfirmed ? <>
        <p className="value"><strong>{user.email}</strong><span className="chip chip-wait"><Icon id="i-clock" />Neconfirmată</span></p>
        {resent ? ok('Ți-am trimis din nou emailul', 'Linkul vechi nu mai e valabil: deschide-l pe cel nou. Poți cere altul peste 60 de secunde.')
          : <p className="hint">Deschide linkul de confirmare din email (valabil 24 de ore). Până atunci nu poți raporta, vota, comenta sau urmări sesizări.</p>}
        <div className="btns">
          {resent ? <button type="button" className="btn btn-secondary btn-block" disabled><Icon id="i-hourglass" />Poți retrimite peste 60 de secunde</button>
            : <button type="button" className="btn btn-secondary btn-block" onClick={resend} disabled={resendBusy}><Icon id="i-refresh" />Retrimite emailul</button>}
          <Link className="btn btn-secondary btn-block" href={loginHref('DS-010')}><Icon id="i-mail" />Schimbă adresa</Link>
        </div></>
      : <>
        <p className="value"><strong>{user.email}</strong><span className="chip chip-ok"><Icon id="i-rezolvata" />Confirmată</span></p>
        <p className="hint"><Icon id="i-lock" /> Adresa confirmată nu se mai poate schimba: o adresă are un singur cont.</p></>}
    </section>
  );

  const forgot = <Link className="btn-link" href="/auth/reset-password?din=DS-010">Am uitat parola</Link>;
  const passwordCard = (
    <section className="auth-card" aria-labelledby="pw-h"><h2 className="sec-title" id="pw-h">Parola</h2>
      <form className="auth-form" noValidate onSubmit={savePassword} aria-busy={busy('pw') || undefined}>
        <AuthField id="pw-current" label="Parola actuală" type="password" auto="current-password" value={current} onChange={setCurrent} error={pwErr.current} top={forgot}
          disabled={locked || busy('pw')} showPw={showPw} onTogglePw={() => setShowPw(s => !s)} maxLength={1024} />
        <AuthField id="pw-new" label="Parola nouă" type="password" auto="new-password" value={fresh} onChange={setFresh} error={pwErr.fresh} hint={PASSWORD_HINT}
          disabled={locked || busy('pw')} showPw={showPw} onTogglePw={() => setShowPw(s => !s)} maxLength={1024} />
        {pwState === 'ok' && ok('Am schimbat parola', 'Te-am deconectat de pe celelalte dispozitive. Aici rămâi în cont; folosește parola nouă data viitoare când intri.')}
        {pwState === 'error' && bad('Nu am putut schimba parola', 'Verifică-ți conexiunea la internet și încearcă din nou. Parolele scrise au rămas în câmpuri.')}
        {locked && bad('Prea multe încercări', 'Ai scris greșit parola actuală de 5 ori în 10 minute, așa că am oprit schimbarea parolei și intrarea în cont pentru 10 minute. Așa îți protejăm contul.',
          <>Încearcă din nou peste 10 minute sau <Link href="/auth/reset-password?din=DS-010">alege o parolă nouă</Link>.</>)}
        {locked ? <button type="button" className="btn btn-primary btn-block" disabled><Icon id="i-lock" />Încearcă din nou peste 10 minute</button>
          : busy('pw') ? busyBtn('Se schimbă parola…')
          : <button type="submit" className="btn btn-primary btn-block"><Icon id="i-lock" />{pwState === 'error' ? 'Încearcă din nou' : 'Schimbă parola'}</button>}
      </form></section>
  );

  const on = notify === true && !unconfirmed;
  const notifCard = !citizen ? (
    <section className="auth-card" aria-labelledby="notif-h"><h2 className="sec-title" id="notif-h">Notificări prin email</h2>
      <p><Icon id="i-triage" /> Ca {user.role === 'admin' ? 'admin' : 'operator'} nu urmărești sesizări, așa că nu primești emailuri de notificare. Le vezi pe toate în <Link href="/operator/triage">coada de triaj</Link>.</p></section>
  ) : (
    <section className="auth-card" aria-labelledby="notif-h"><h2 className="sec-title" id="notif-h">Notificări prin email</h2>
      <button type="button" className="switch" role="switch" aria-checked={on} aria-describedby="notif-hint" onClick={toggle} disabled={unconfirmed || notify === null || notifyBusy}>
        <span className="sw-label">Emailuri când se schimbă sesizările urmărite<small>Status nou, rezolvare, respingere, redeschidere, unire</small></span>
        <span className="sw-end">{unconfirmed && <Icon id="i-lock" />}{on ? 'Pornite' : 'Oprite'}<span className="track" aria-hidden="true"><span className="knob" /></span></span></button>
      <p className="hint" id="notif-hint">{unconfirmed ? 'Confirmă-ți emailul ca să poți urmări sesizări și primi emailuri.'
        : 'Strângem toate schimbările din 5 minute într-un singur email, ca să nu primești câte unul pentru fiecare. Sesizările rămân urmărite și când emailurile sunt oprite.'}</p>
      {notifyMsg && <p className="hint" role="status"><Icon id="i-rezolvata" /> {notifyMsg}</p>}
    </section>
  );

  const outCard = (
    <section className="auth-card" aria-labelledby="out-h"><h2 className="sec-title" id="out-h">Ieși din cont</h2>
      <p className="hint">Pe acest dispozitiv. Ca să intri din nou, ai nevoie de email și parolă.</p>
      <button type="button" className="btn btn-secondary btn-block" onClick={signOut}><Icon id="i-login" />Ieși din cont</button></section>
  );

  return shell(<><Toast /><h1 className="auth-title">Contul meu</h1>{nameCard}{emailCard}{passwordCard}{notifCard}{outCard}</>);
}
