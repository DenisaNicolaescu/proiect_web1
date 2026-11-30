// DS-007 · Intră în cont și înregistrare (Bucata 8), built from docs/design/mocks/DS-007.html: /auth/login and
// /auth/register, switched by the two buttons at the top; the email confirmation states (D-017): "Verifică-ți emailul" with
// resend (once a minute, D-016) and "Schimbă adresa", the link of the email (/auth/login?confirmare=<token>, plan
// assumption 2), expired or confirmed. No "Ai intrat în cont" screen: after signing in, straight back where the person was
// (?din, PATTERN-004), with "Bine ai revenit" (Q-028). A signed-in account that opens the page goes back at once, or, while
// unconfirmed, sees "Verifică-ți emailul" (plan assumption 4).
import './Auth.css';
import { NAME_MAX, type SessionUser } from '@proiect/shared';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { COMMON_PASSWORD, PASSWORD_HINT, authCall, authHref, nameProblem, passwordProblem, refreshSession, returnTo, setUser, signedInToast,
  useSession, type Reply } from '../auth';
import { AppBar } from '../components/AppBar';
import { AuthField } from '../components/AuthField';
import { Icon } from '../components/Icon';
import { Link, navigate, withoutParam } from '../router';
import { useDesktop } from '../useDesktop';
import { useTitle } from './useTitle';

type Mode = 'login' | 'register';
type Card = 'form' | 'verify' | 'change' | 'confirming' | 'confirmed' | 'expired' | 'confirmError';
type Top = null | 'wrong' | 'ratelimit' | 'error' | { text: string } | 'signInFirst';
const RESEND_MS = 60_000; // D-016

const TITLES: Record<Card, string> = { form: '', verify: 'Verifică-ți emailul', change: 'Schimbă adresa', confirming: 'Confirmăm adresa',
  confirmed: 'Emailul tău e confirmat', expired: 'Linkul de confirmare a expirat', confirmError: 'Nu am putut verifica linkul' };

export function Auth({ pathname, search }: { pathname: string; search: string }) {
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : null;
  const mode: Mode = pathname.startsWith('/auth/register') ? 'register' : 'login';
  const ret = returnTo(search);
  const token = new URLSearchParams(search).get('confirmare');

  const [card, setCard] = useState<Card>(token ? 'confirming' : 'form');
  const [f, setF] = useState({ name: '', email: '', password: '', website: '', newEmail: '' });
  const [err, setErr] = useState<Record<string, ReactNode>>({});
  const [top, setTop] = useState<Top>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [resent, setResent] = useState(false);
  const [changed, setChanged] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }));
  useTitle(`${card === 'form' ? (mode === 'register' ? 'Creează cont' : 'Intră în cont') : TITLES[card]} · Harta sesizărilor`, true); // Q-058

  // The link of the confirmation email: used once, even when React runs the effect twice in development
  const confirming = useRef(false);
  const confirm = async () => {
    setCard('confirming');
    const r = await authCall('/confirm', { token });
    // Q-057: the used link leaves the address, so Reload or Back does not show "expirat" to someone just confirmed
    if (r.ok) { setCard('confirmed'); navigate(`${pathname}${withoutParam(search, 'confirmare')}`, { replace: true }); void refreshSession(); }
    else setCard(r.status === 410 || r.status === 400 ? 'expired' : 'confirmError');
  };
  useEffect(() => { if (token && !confirming.current) { confirming.current = true; void confirm(); } }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // A signed-in account: back where it was, or "Verifică-ți emailul" while unconfirmed (plan assumption 4)
  useEffect(() => {
    if (token || card !== 'form' || !user) return;
    if (user.confirmed) navigate(ret.href, { replace: true });
    else setCard('verify');
  }, [user, token, card, ret.href]);

  // "Poți retrimite peste 60 de secunde", then the button comes back
  useEffect(() => {
    if (!resent) return;
    const t = window.setTimeout(() => setResent(false), RESEND_MS);
    return () => clearTimeout(t);
  }, [resent]);

  // D-016: sign-in waits 10 minutes, then the form works again without a reload
  useEffect(() => {
    if (top !== 'ratelimit') return;
    const t = window.setTimeout(() => setTop(null), 10 * 60_000);
    return () => clearTimeout(t);
  }, [top]);


  const switchMode = (m: Mode) => { setErr({}); setTop(null); navigate(authHref(m, ret.query), { replace: true }); };

  const signedIn = (u: SessionUser) => { setUser(u); navigate(ret.href, { toast: signedInToast(u) }); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errors: Record<string, ReactNode> = {};
    if (mode === 'login') {
      if (!f.email.trim()) errors.email = 'Scrie adresa de email cu care ți-ai făcut contul.';
      if (!f.password) errors.password = 'Scrie parola.';
    } else {
      const n = nameProblem(f.name); if (n) errors.name = n;
      if (!f.email.trim()) errors.email = 'Scrie adresa de email.';
      const p = passwordProblem(f.password); if (p) errors.password = p;
    }
    setErr(errors);
    setTop(null);
    if (Object.keys(errors).length) return;
    setBusy(true);
    const r: Reply<{ user: SessionUser }> = mode === 'login'
      ? await authCall('/login', { email: f.email, password: f.password })
      : await authCall('/register', { name: f.name, email: f.email, password: f.password, ...(f.website ? { website: f.website } : {}) });
    setBusy(false);
    if (r.ok) {
      if (mode === 'login') return signedIn(r.data.user);
      setUser(r.data.user);
      return setCard('verify');
    }
    if (r.status === 401) { setTop('wrong'); setF(s => ({ ...s, password: '' })); return; }
    if (r.code === 'too_many_attempts') return setTop('ratelimit');
    if (r.status === 429 && r.message) return setTop({ text: r.message });
    if (r.code === 'email_used') return setErr({ email: usedError });
    if (r.code === 'password_common') return setErr({ password: COMMON_PASSWORD });
    if (r.code === 'password_short') return setErr({ password: passwordProblem(f.password) });
    if (r.code === 'name') return setErr({ name: nameProblem(f.name) ?? r.message });
    if (r.code === 'email') return setErr({ email: 'Scrie o adresă de email validă.' });
    setTop('error');
  }

  async function resend() {
    const r = await authCall('/confirm/resend');
    if (r.ok || r.status === 429) { setResent(true); setCard('verify'); return; }
    if (r.status === 401) { setCard('form'); setTop('signInFirst'); navigate(`/auth/login${ret.query}`, { replace: true }); return; }
    if (r.status === 403) { void refreshSession(); setCard('confirmed'); return; }
    setTop('error');
  }

  async function changeAddress(e: FormEvent) {
    e.preventDefault();
    if (!f.newEmail.trim()) return setErr({ newEmail: 'Scrie adresa nouă.' });
    setBusy(true);
    const r = await authCall<{ user: SessionUser }>('/email', { email: f.newEmail });
    setBusy(false);
    if (r.ok) { setUser(r.data.user); setChanged(true); setResent(false); setErr({}); setTop(null); setCard('verify'); return; }
    if (r.code === 'email_used') return setErr({ newEmail: 'Există deja un cont cu adresa asta: o adresă poate avea un singur cont.' });
    // D-041 (6): 60 seconds since the last link, or 5 changes in one hour from this connection; the server's message says which
    if (r.status === 429) return setErr({ newEmail: r.message ?? 'Poți trimite un link nou peste 60 de secunde.' });
    if (r.status === 400) return setErr({ newEmail: 'Scrie o adresă de email validă.' });
    setTop('error');
  }

  const forgotHref = `/auth/reset-password${ret.query}`;
  const usedError = <>Există deja un cont cu adresa asta: o adresă poate avea un singur cont.{' '}
    <button type="button" className="btn-link" onClick={() => switchMode('login')}>Intră în cont</button> sau{' '}
    <Link className="btn-link" href={forgotHref}>alege o parolă nouă</Link>.</>;

  const errorMsg = (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut verifica datele</div>
      <p>Verifică-ți conexiunea la internet și încearcă din nou. Ce ai scris a rămas în formular.</p></div>
  );
  const topMsg = top === 'wrong' ? (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Emailul sau parola nu se potrivesc</div>
      <p>Verifică-le și încearcă din nou. Dacă nu mai știi parola, <Link href={forgotHref}>alege una nouă</Link>.</p>
      <p>După 5 încercări greșite în 10 minute, va trebui să aștepți 10 minute.</p></div>
  ) : top === 'ratelimit' ? (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-lock" />Prea multe încercări</div>
      <p>Ai încercat de 5 ori în 10 minute cu date greșite, așa că am oprit autentificarea pentru 10 minute. Așa îți protejăm contul.</p>
      <p>Încearcă din nou peste 10 minute sau <Link href={forgotHref}>alege o parolă nouă</Link>.</p></div>
  ) : top === 'error' ? errorMsg
    : top === 'signInFirst' ? <div className="msg msg-note" role="status"><p>Intră în cont ca să-ți trimitem un link nou.</p></div>
    : top ? <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{top.text}</div></div> : null;

  const head = (icon: string, cls: string, title: string, sub?: ReactNode) => (
    <><span className={`auth-ico ${cls}`}><Icon id={icon} size="lg" /></span><h1 className="auth-title">{title}</h1>{sub && <p className="auth-sub">{sub}</p>}</>
  );
  const resendBlock = resent ? (
    <><div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Ți-am trimis din nou emailul</div>
      <p>Linkul vechi nu mai e valabil: deschide-l pe cel nou. Poți cere altul peste 60 de secunde.</p></div>
      <button type="button" className="btn btn-secondary btn-block" disabled><Icon id="i-hourglass" />Poți retrimite peste 60 de secunde</button></>
  ) : <button type="button" className="btn btn-secondary btn-block" onClick={resend}><Icon id="i-refresh" />Retrimite emailul</button>;
  const changeButton = user && !user.confirmed
    ? <button type="button" className="btn btn-secondary btn-block" onClick={() => { setErr({}); setTop(null); setCard('change'); }}><Icon id="i-mail" />Schimbă adresa</button> : null;

  let body: ReactNode;
  if (card === 'confirming') body = (
    <div className="auth-card" role="status" aria-busy="true">{head('i-mail', '', TITLES.confirming)}
      <p className="loading-note"><Icon id="i-hourglass" />Se verifică linkul…</p></div>
  );
  else if (card === 'confirmError') body = (
    <div className="auth-card">{head('i-alert', 'bad', TITLES.confirmError, 'Verifică-ți conexiunea la internet și încearcă din nou.')}
      <div className="btns"><button type="button" className="btn btn-primary btn-block" onClick={confirm}><Icon id="i-refresh" />Încearcă din nou</button></div></div>
  );
  else if (card === 'confirmed') body = (
    <div className="auth-card" role="status">{head('i-rezolvata', 'ok', TITLES.confirmed, 'Mulțumim! Acum poți raporta, vota, comenta și urmări sesizări.')}
      <div className="btns"><Link className="btn btn-primary btn-block" href={ret.href}><Icon id="i-back" />{ret.label}</Link></div></div>
  );
  else if (card === 'expired') body = (
    <div className="auth-card" role="status">{head('i-clock', 'bad', TITLES.expired, 'Linkul e valabil 24 de ore, iar un link nou îl anulează pe cel vechi.')}
      <p>Cere un link nou și deschide-l pe cel mai recent primit.</p>
      {top === 'error' && errorMsg}
      <div className="btns">{resent ? resendBlock : <button type="button" className="btn btn-primary btn-block" onClick={resend}><Icon id="i-mail" />Trimite-mi un link nou</button>}
        {changeButton}<Link className="btn btn-ghost btn-block" href="/">Mergi la hartă</Link></div></div>
  );
  else if (card === 'verify') body = (
    <div className="auth-card" role="status">{head('i-mail', '', TITLES.verify,
      <>Ți-am trimis un link de confirmare la <strong>{user?.email}</strong>. Deschide-l în cel mult 24 de ore.</>)}
      <p>Până atunci ești în cont, dar nu poți raporta, vota, comenta sau urmări sesizări.</p>
      {changed && <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Am schimbat adresa</div>
        <p>Linkul trimis la adresa veche nu mai e valabil, iar adresa veche e din nou liberă.</p></div>}
      {top === 'error' && errorMsg}
      <p className="hint">Nu găsești emailul? Uită-te și în Spam. Ai greșit adresa? Schimb-o mai jos.</p>
      <div className="btns">{resendBlock}{changeButton}<Link className="btn btn-ghost btn-block" href={ret.href}>Continuă fără confirmare</Link></div></div>
  );
  else if (card === 'change') body = (
    <div className="auth-card">{head('i-mail', '', TITLES.change,
      <>Acum: <strong>{user?.email}</strong>. Contul nu e confirmat încă, așa că poți folosi altă adresă.</>)}
      {top === 'error' && errorMsg}
      <form className="auth-form" noValidate onSubmit={changeAddress} aria-busy={busy || undefined}>
        <AuthField id="email-new" label="Adresa nouă" type="email" auto="email" value={f.newEmail} onChange={set('newEmail')} disabled={busy} maxLength={254}
          error={err.newEmail} hint="Îți trimitem acolo un link nou. Linkul trimis la adresa veche nu mai merge, iar adresa veche rămâne liberă pentru alt cont." />
        <div className="btns">
          <button type="submit" className="btn btn-primary btn-block" disabled={busy} aria-busy={busy || undefined}>
            <Icon id={busy ? 'i-hourglass' : 'i-send'} />{busy ? 'Se trimite…' : 'Trimite linkul la adresa nouă'}</button>
          <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={() => setCard('verify')}>Renunță</button></div>
      </form></div>
  );
  else {
    const reg = mode === 'register';
    const locked = busy || top === 'ratelimit';
    const button = busy
      ? <button type="submit" className="btn btn-primary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />{reg ? 'Se creează contul…' : 'Se verifică…'}</button>
      : top === 'ratelimit' && !reg ? <button type="submit" className="btn btn-primary btn-block" disabled><Icon id="i-lock" />Încearcă din nou peste 10 minute</button>
      : <button type="submit" className="btn btn-primary btn-block"><Icon id={top === 'error' ? 'i-refresh' : reg ? 'i-user' : 'i-login'} />
          {top === 'error' ? 'Încearcă din nou' : reg ? 'Creează contul' : 'Intră în cont'}</button>;
    // Q-059: real links, so /auth/register can be opened in a new tab and found; the current one is aria-current
    const tab = (m: Mode, label: string) =>
      <Link href={authHref(m, ret.query)} replace aria-current={mode === m ? 'page' : undefined} aria-disabled={busy || undefined}
        onClick={e => { if (busy || mode === m) e.preventDefault(); else { setErr({}); setTop(null); } }}>{label}</Link>;
    body = (
      <div className="auth-card"><h1 className="auth-title">{reg ? 'Creează-ți cont' : 'Intră în cont'}</h1>
        <p className="auth-sub">{reg ? 'Cu un cont poți raporta, vota, comenta și urmări sesizările din Cartierul Tineretului.' : 'Ca să raportezi, să votezi, să comentezi și să urmărești sesizări.'}</p>
        <p className="return-note"><Icon id="i-back" /><span>După ce intri, te întorci la <strong>{ret.label.replace(/^Înapoi la /, '')}</strong>.</span></p>
        <div className="auth-tabs">{tab('login', 'Intră în cont')}{tab('register', 'Creează cont')}</div>
        {!reg && topMsg}{reg && top && top !== 'wrong' && top !== 'ratelimit' && topMsg}
        <form className="auth-form" noValidate onSubmit={submit} aria-busy={busy || undefined}>
          {/* maxlength counts UTF-16 units (an emoji is two): 2 × lets every valid name in; nameProblem counts characters (D-028) */}
          {reg && <AuthField id="name" label="Nume" auto="name" value={f.name} onChange={set('name')} disabled={locked} error={err.name} maxLength={2 * (NAME_MAX + 20)}
            hint="Apare la sesizările și comentariile tale. Poți folosi doar prenumele și inițiala, de ex. „Ana P.”. Poți raporta și anonim." />}
          <AuthField id="email" label="Email" type="email" auto="email" value={f.email} onChange={set('email')} disabled={locked} error={err.email} maxLength={254}
            hint={reg ? 'Îți trimitem un link ca să-ți confirmi adresa. O adresă poate avea un singur cont.' : undefined} />
          <AuthField id={reg ? 'pw-new' : 'pw'} label="Parola" type="password" auto={reg ? 'new-password' : 'current-password'} value={f.password}
            onChange={set('password')} disabled={locked} error={err.password} showPw={showPw} onTogglePw={() => setShowPw(s => !s)} maxLength={1024}
            hint={reg ? PASSWORD_HINT : undefined} top={reg ? undefined : <Link className="btn-link" href={forgotHref}>Am uitat parola</Link>} />
          {/* Honeypot (D-006, D-041 (3)): people never see it; a bot that fills it is refused */}
          {reg && <div className="hp" aria-hidden="true"><label>Nu completa acest câmp<input name="website" tabIndex={-1} autoComplete="off"
            value={f.website} onChange={e => set('website')(e.target.value)} /></label></div>}
          {button}
        </form>
      </div>
    );
  }

  return (
    <div className={`app ds-007 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-007" />
      <main className="page"><div className="auth">{body}</div></main>
    </div>
  );
}
