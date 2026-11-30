// DS-008 · Resetarea parolei (Bucata 8), built from docs/design/mocks/DS-008.html. Two parts on /auth/reset-password:
// asking for the link ("Dacă adresa are cont…": the same answer either way, D-016; resend once a minute), then the page the
// link opens (?token=, plan assumption 2): the new password once, with "Arată", expired link (1 hour), success. The reset
// ends every session (D-029), this one too, so the success leads to DS-007, still carrying ?din.
import './Auth.css';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { COMMON_PASSWORD, PASSWORD_HINT, authCall, passwordProblem, returnTo, setUser } from '../auth';
import { AppBar } from '../components/AppBar';
import { AuthField } from '../components/AuthField';
import { Icon } from '../components/Icon';
import { Link, navigate, withoutParam } from '../router';
import { useDesktop } from '../useDesktop';
import { useTitle } from './useTitle';

type Card = 'request' | 'sent' | 'checking' | 'new' | 'expired' | 'success' | 'checkError';
const TITLES: Record<Card, string> = { request: 'Ai uitat parola?', sent: 'Verifică-ți emailul', checking: 'Alege o parolă nouă',
  new: 'Alege o parolă nouă', expired: 'Linkul a expirat', success: 'Parola ta e schimbată', checkError: 'Nu am putut verifica linkul' };
const RESEND_MS = 60_000; // D-016

export function PasswordReset({ search }: { search: string }) {
  const desktop = useDesktop();
  const ret = returnTo(search);
  const token = new URLSearchParams(search).get('token');
  const loginHref = `/auth/login${ret.query}`;

  const [card, setCard] = useState<Card>(token ? 'checking' : 'request');
  const [email, setEmail] = useState('');
  const [account, setAccount] = useState(''); // the address of the link, shown on the new-password page
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<ReactNode>(null);
  const [top, setTop] = useState<null | 'error' | { text: string }>(null);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  useTitle(`${TITLES[card]} · Harta sesizărilor`, true); // Q-058

  // The page of the link: is it still valid, and for which address (it is not used up until the password is saved)
  const check = async () => {
    setCard('checking');
    const r = await authCall<{ email: string }>(`/reset/${encodeURIComponent(token ?? '')}`, undefined, 'GET');
    if (r.ok) { setAccount(r.data.email); setCard('new'); }
    else setCard(r.status === 410 || r.status === 400 ? 'expired' : 'checkError');
  };
  const checked = useRef(false);
  useEffect(() => { if (token && !checked.current) { checked.current = true; void check(); } }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!resent) return;
    const t = window.setTimeout(() => setResent(false), RESEND_MS);
    return () => clearTimeout(t);
  }, [resent]);

  async function request(e?: FormEvent) {
    e?.preventDefault();
    if (!email.trim()) return setErr('Scrie adresa de email cu care ți-ai făcut contul.');
    setErr(null); setTop(null); setBusy(true);
    const r = await authCall('/reset/request', { email });
    setBusy(false);
    if (r.ok) { if (card === 'sent') setResent(true); else setCard('sent'); return; }
    if (r.status === 429 && r.message) return setTop({ text: r.message });
    setTop('error');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const p = passwordProblem(password);
    if (p) return setErr(p);
    setErr(null); setTop(null); setBusy(true);
    const r = await authCall('/reset', { token, password });
    setBusy(false);
    if (r.ok) { // D-029: this session ended too. Q-057: the used link leaves the address, so Reload does not show "expirat"
      setUser(null); setCard('success'); navigate(`/auth/reset-password${withoutParam(search, 'token')}`, { replace: true }); return;
    }
    if (r.status === 410) return setCard('expired');
    if (r.status === 429 && r.message) return setTop({ text: r.message }); // D-041 (7): too many wrong links from this connection
    if (r.code === 'password_common') return setErr(COMMON_PASSWORD);
    if (r.code === 'password_short') return setErr(passwordProblem(password));
    setTop('error');
  }

  const newLink = () => { setErr(null); setTop(null); setCard('request'); navigate(`/auth/reset-password${ret.query}`, { replace: true }); };
  const head = (icon: string, cls: string, title: string, sub?: ReactNode) => (
    <><span className={`auth-ico ${cls}`}><Icon id={icon} size="lg" /></span><h1 className="auth-title">{title}</h1>{sub && <p className="auth-sub">{sub}</p>}</>
  );
  const errorMsg = (title: string, text: string) => (
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{title}</div><p>{text}</p></div>
  );

  let body: ReactNode;
  if (card === 'request') body = (
    <div className="auth-card"><h1 className="auth-title">{TITLES.request}</h1>
      <p className="auth-sub">Scrie adresa cu care ți-ai făcut contul. Îți trimitem un link ca să alegi o parolă nouă.</p>
      {top === 'error' ? errorMsg('Nu am putut trimite cererea', 'Verifică-ți conexiunea la internet și încearcă din nou. Adresa a rămas în formular.')
        : top && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{top.text}</div></div>}
      <form className="auth-form" noValidate onSubmit={request} aria-busy={busy || undefined}>
        <AuthField id="email" label="Email" type="email" auto="email" value={email} onChange={setEmail} disabled={busy} error={err} maxLength={254} />
        {busy ? <button type="submit" className="btn btn-primary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />Se trimite…</button>
          : <button type="submit" className="btn btn-primary btn-block"><Icon id={top === 'error' ? 'i-refresh' : 'i-mail'} />{top === 'error' ? 'Încearcă din nou' : 'Trimite-mi linkul'}</button>}
      </form>
      <p className="auth-alt">Îți amintești parola?<Link className="btn-link" href={loginHref}>Intră în cont</Link></p></div>
  );
  else if (card === 'sent') body = (
    <div className="auth-card" role="status">{head('i-mail', '', TITLES.sent, <>Dacă adresa <strong>{email.trim()}</strong> are cont, ți-am trimis un link ca să alegi o parolă nouă.</>)}
      <p>Linkul e valabil o oră. Deschide-l pe cel mai recent primit.</p>
      <p className="hint">Nu găsești emailul? Uită-te și în Spam sau verifică dacă ai scris adresa cu care ți-ai făcut contul.</p>
      {top === 'error' && errorMsg('Nu am putut trimite cererea', 'Verifică-ți conexiunea la internet și încearcă din nou.')}
      {top && top !== 'error' && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{top.text}</div></div>}
      <div className="btns">
        {resent ? <><div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />Am trimis din nou cererea</div>
            <p>Dacă adresa are cont, primești un link nou; cel vechi nu mai e valabil. Poți cere altul peste 60 de secunde.</p></div>
            <button type="button" className="btn btn-secondary btn-block" disabled><Icon id="i-hourglass" />Poți retrimite peste 60 de secunde</button></>
          : <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={() => request()}><Icon id="i-refresh" />Retrimite emailul</button>}
        <Link className="btn btn-ghost btn-block" href={loginHref}><Icon id="i-back" />Înapoi la intrarea în cont</Link></div></div>
  );
  else if (card === 'checking') body = (
    <div className="auth-card" role="status" aria-busy="true"><h1 className="auth-title">{TITLES.checking}</h1>
      <p className="loading-note"><Icon id="i-hourglass" />Se verifică linkul…</p></div>
  );
  else if (card === 'checkError') body = (
    <div className="auth-card">{head('i-alert', 'bad', TITLES.checkError, 'Verifică-ți conexiunea la internet și încearcă din nou.')}
      <div className="btns"><button type="button" className="btn btn-primary btn-block" onClick={check}><Icon id="i-refresh" />Încearcă din nou</button></div></div>
  );
  else if (card === 'new') body = (
    <div className="auth-card"><h1 className="auth-title">{TITLES.new}</h1>
      <p className="auth-sub">Pentru contul <strong>{account}</strong>.</p>
      {top === 'error' && errorMsg('Nu am putut salva parola', 'Verifică-ți conexiunea la internet și încearcă din nou. Parola a rămas în formular.')}
      {top && top !== 'error' && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{top.text}</div></div>}
      <form className="auth-form" noValidate onSubmit={save} aria-busy={busy || undefined}>
        <AuthField id="pw-new" label="Parola nouă" type="password" auto="new-password" value={password} onChange={setPassword} disabled={busy}
          error={err} hint={PASSWORD_HINT} showPw={showPw} onTogglePw={() => setShowPw(s => !s)} maxLength={1024} />
        {busy ? <button type="submit" className="btn btn-primary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />Se salvează…</button>
          : <button type="submit" className="btn btn-primary btn-block"><Icon id="i-lock" />Salvează parola nouă</button>}
      </form></div>
  );
  else if (card === 'expired') body = (
    <div className="auth-card" role="status">{head('i-clock', 'bad', TITLES.expired, 'Linkul pentru o parolă nouă e valabil o oră, iar un link nou îl anulează pe cel vechi.')}
      <p>Cere un link nou și deschide-l pe cel mai recent primit.</p>
      <div className="btns"><button type="button" className="btn btn-primary btn-block" onClick={newLink}><Icon id="i-mail" />Cere un link nou</button>
        <Link className="btn btn-ghost btn-block" href={loginHref}>Înapoi la intrarea în cont</Link></div></div>
  );
  else body = (
    <div className="auth-card" role="status">{head('i-rezolvata', 'ok', TITLES.success, 'Te-am deconectat de pe celelalte dispozitive. Intră în cont cu parola nouă.')}
      <div className="btns"><Link className="btn btn-primary btn-block" href={loginHref}><Icon id="i-login" />Intră în cont</Link></div></div>
  );

  return (
    <div className={`app ds-008 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-008" />
      <main className="page"><div className="auth">{body}</div></main>
    </div>
  );
}
