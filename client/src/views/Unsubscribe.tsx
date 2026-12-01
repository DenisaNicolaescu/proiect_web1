// DS-010 · Pagina de dezabonare (Bucata 14), built from docs/design/mocks/DS-010.html: /unsubscribe?t=<token>, the link of DS-014, no sign-in
// (D-019, Q-031, Q-033). Opening it changes nothing (a link scanner must not unsubscribe anyone): one button, "Oprește emailurile", then
// "Repornește emailurile". The token never expires; "Linkul nu e valid" only for one that does not exist. The follows stay.
import './Auth.css';
import './Profile.css';
import { useEffect, useState, type ReactNode } from 'react';
import { loginHref, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { Link } from '../router';
import { unsubscribeToken } from '../profile';
import { useDesktop } from '../useDesktop';
import { UNSUBSCRIBE_TITLE, useTitle } from './useTitle';

type Card = 'checking' | 'ask' | 'off' | 'on' | 'invalid' | 'checkError';
type Reply = { notify: boolean };

async function call(token: string, notify?: boolean): Promise<{ ok: true; notify: boolean } | { ok: false; invalid: boolean }> {
  try {
    const res = notify === undefined ? await fetch(`/api/unsubscribe/${encodeURIComponent(token)}`, { headers: { accept: 'application/json' } })
      : await fetch('/api/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ token, notify }) });
    if (res.ok) return { ok: true, notify: ((await res.json()) as Reply).notify };
    return { ok: false, invalid: res.status === 404 };
  } catch { return { ok: false, invalid: false }; }
}

export function Unsubscribe({ search }: { search: string }) {
  useTitle(UNSUBSCRIBE_TITLE, true); // a link of an email: not indexed
  const desktop = useDesktop();
  const session = useSession();
  const signedIn = session.status === 'ready' && !!session.user;
  const token = unsubscribeToken(search);
  const [card, setCard] = useState<Card>(token ? 'checking' : 'invalid');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Only asks whether the token exists and what it is now (a person who already stopped the emails sees "Repornește")
  const check = async () => {
    if (!token) return;
    setCard('checking');
    const r = await call(token);
    setCard(r.ok ? (r.notify ? 'ask' : 'off') : r.invalid ? 'invalid' : 'checkError');
  };
  useEffect(() => { void check(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function set(notify: boolean) {
    if (!token) return;
    setBusy(true); setFailed(false);
    const r = await call(token, notify);
    setBusy(false);
    if (r.ok) return setCard(r.notify ? 'on' : 'off');
    if (r.invalid) return setCard('invalid');
    setFailed(true);
  }

  const head = (icon: string, cls: string, title: string) => <><span className={`auth-ico ${cls}`}><Icon id={icon} size="lg" /></span><h1 className="auth-title">{title}</h1></>;
  const toProfile = <Link className="btn btn-ghost btn-block" href={signedIn ? '/me/profile' : loginHref('DS-010')}><Icon id="i-user" />Mergi la contul tău</Link>;
  const map = (cls: string) => <Link className={`btn ${cls} btn-block`} href="/"><Icon id="i-map" />Mergi la hartă</Link>;

  let body: ReactNode;
  if (card === 'checking') body = <><h1 className="auth-title">Emailurile de notificare</h1><p className="loading-note" role="status"><Icon id="i-hourglass" />Se verifică linkul…</p></>;
  else if (card === 'checkError') body = <>{head('i-alert', 'bad', 'Nu am putut verifica linkul')}
    <p>Verifică-ți conexiunea la internet și încearcă din nou.</p>
    <div className="btns"><button type="button" className="btn btn-primary btn-block" onClick={check}><Icon id="i-refresh" />Încearcă din nou</button></div></>;
  else if (card === 'invalid') body = <>{head('i-alert', 'bad', 'Linkul de dezabonare nu e valid')}
    <p>Nu am recunoscut linkul. Poate s-a copiat doar o parte din el.</p>
    <p className="hint">Deschide linkul din cel mai recent email sau intră în cont și oprește emailurile din profil.</p>
    <div className="btns"><Link className="btn btn-primary btn-block" href={loginHref('DS-010')}><Icon id="i-login" />Intră în cont</Link>
      <Link className="btn btn-ghost btn-block" href="/">Mergi la hartă</Link></div></>;
  else if (card === 'off') body = <>{head('i-rezolvata', 'ok', 'Am oprit emailurile de notificare')}
    <p>Nu mai primești emailuri când se schimbă sesizările pe care le urmărești. Sesizările rămân urmărite.</p>
    <p className="hint">Te-ai răzgândit? Le poți reporni de aici sau oricând din profil.</p>
    {failed && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut reporni emailurile</div><p>Nu s-a schimbat nimic. Verifică-ți conexiunea la internet și apasă din nou butonul.</p></div>}
    <div className="btns">{busy ? <button type="button" className="btn btn-secondary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />Se repornesc…</button>
      : <button type="button" className="btn btn-secondary btn-block" onClick={() => set(true)}><Icon id="i-bell" />Repornește emailurile</button>}{toProfile}</div></>;
  else if (card === 'on') body = <>{head('i-bell', 'ok', 'Am repornit emailurile')}
    <p>Primești din nou un email când se schimbă sesizările pe care le urmărești.</p>
    <div className="btns">{map('btn-secondary')}{toProfile}</div></>;
  else body = <>{head('i-mail', '', 'Oprești emailurile de notificare?')}
    <p>Nu vei mai primi emailuri când se schimbă sesizările pe care le urmărești. Sesizările rămân urmărite.</p>
    <p className="hint">Emailurile despre cont (confirmarea adresei, parola nouă) vin în continuare.</p>
    {failed && <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut opri emailurile</div><p>Nu s-a schimbat nimic. Verifică-ți conexiunea la internet și apasă din nou butonul.</p></div>}
    <div className="btns">{busy ? <button type="button" className="btn btn-primary btn-block" disabled aria-busy="true"><Icon id="i-hourglass" />Se opresc emailurile…</button>
      : <button type="button" className="btn btn-primary btn-block" onClick={() => set(false)}><Icon id={failed ? 'i-refresh' : 'i-x'} />{failed ? 'Încearcă din nou' : 'Oprește emailurile'}</button>}
      <Link className="btn btn-ghost btn-block" href="/">Nu, păstrează-le</Link></div></>;

  return (
    <div className={`app ds-010 ds-unsub ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-010" />
      <main className="page"><div className="auth"><div className="auth-card" role="status">{body}</div></div></main>
    </div>
  );
}
