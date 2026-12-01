// DS-005 · Statistici publice (Bucata 16), built from docs/design/mocks/DS-005.html: /statistics. The figures come from
// GET /api/statistics (D-016), computed from the data; each says how many sesizări it comes from. A category with 0–2 sesizări
// shows "Prea puține date"; the ones without any are grouped. Public: every role sees it, the header decides the links.
import './Statistics.css';
import { MIN_STAT_N, de, plural, zile, FILTER_STATUSES, type CategoryFigures, type Figures, type Statistics as Stats } from '@proiect/shared';
import { useApi } from '../api';
import { loginHref, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { StatusBadge } from '../components/Status';
import { dayText } from '../format';
import { avgText, dec, pct } from '../statistics';
import { Link } from '../router';
import { useDesktop } from '../useDesktop';
import { STATISTICS_TITLE, useTitle } from './useTitle';

const fmt = (n: number) => n.toLocaleString('ro-RO');
const sesizari = (n: number) => plural(n, 'sesizare', 'sesizări');
const rezolvate = (n: number) => (n === 1 ? '1 sesizare rezolvată' : `${fmt(n)} ${de(n)}sesizări rezolvate`);
const deschise = (n: number) => (n === 1 ? '1 sesizare deschisă' : `${fmt(n)} ${de(n)}sesizări deschise`);
const NONE_YET = <span className="muted">Nicio sesizare rezolvată încă</span>;

export function Statistics() {
  useTitle(STATISTICS_TITLE);
  const desktop = useDesktop();
  const { load, retry } = useApi<Stats>('/api/statistics');
  return (
    <div className={`app ds-005 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-005" />
      <main className="page"><div className="wrap">
        {load.status === 'loading' ? <Loading />
          : load.status !== 'ok' ? <Failed retry={retry} />
          : load.data.total.n === 0 ? <Empty /> : <Loaded s={load.data} desktop={desktop} />}
      </div></main>
    </div>
  );
}

const Head = ({ children }: { children?: React.ReactNode }) => (
  <div><h1 className="title">Statistici publice</h1><p className="sub">{children ?? 'Cartierul Tineretului, Sibiu'}</p></div>
);

function Loading() {
  const sk = (w: string, h = 'var(--space-3)') => <span className="sk" style={{ display: 'block', width: w, height: h }} />;
  return (<>
    <Head /><div className="loading-note" role="status"><Icon id="i-hourglass" />Se calculează statisticile…</div>
    <div className="kpis" aria-hidden="true">{[1, 2, 3, 4].map(k => <div key={k} className="kpi">{sk('60%')}{sk('50%', 'var(--lh-2xl)')}{sk('80%')}</div>)}</div>
    <div aria-hidden="true">{sk('30%', 'var(--lh-lg)')}</div>
    {[1, 2, 3].map(k => <div key={k} className="sk-block" aria-hidden="true" style={{ height: 'calc(var(--space-8) * 3)' }} />)}
  </>);
}

function Failed({ retry }: { retry: () => void }) {
  return (<>
    <Head />
    <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca statisticile</div>
      <p>Verifică-ți conexiunea la internet și încearcă din nou. Harta și lista merg în continuare.</p>
      <div className="btns"><button type="button" className="btn btn-primary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button>
        <Link className="btn btn-secondary" href="/"><Icon id="i-map" />Mergi la hartă</Link></div></div>
  </>);
}

function Empty() {
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  // D-022: Operators and Admins do not report, so they get only the map
  const report = user === undefined || (user && user.role !== 'cetatean') ? null : user
    ? <Link className="btn btn-primary" href="/report"><Icon id="i-plus" />Raportează o problemă</Link>
    : <Link className="btn btn-primary" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>;
  return (<>
    <Head />
    <div className="msg msg-empty"><span className="ico"><Icon id="i-chart" size="lg" /></span><div className="msg-title">Încă nu sunt sesizări</div>
      <p className="muted">Aici vei vedea cât de repede se rezolvă problemele din cartier, pe categorii, după primele sesizări.</p>
      <div className="btns">{report}<Link className="btn btn-secondary" href="/"><Icon id="i-map" />Mergi la hartă</Link></div></div>
  </>);
}

function Loaded({ s, desktop }: { s: Stats; desktop: boolean }) {
  const t = s.total;
  const day = new Date(`${s.today}T12:00:00Z`);
  return (<>
    <Head>Calculate din {sesizari(t.n)} din Cartierul Tineretului, la zi: <time dateTime={s.today}>{dayText(day)}</time>.</Head>
    <Kpis f={t} /><Statuses f={t} /><Categories s={s} desktop={desktop} /><How />
  </>);
}

function Kpis({ f }: { f: Figures }) {
  const tile = (icon: string, label: string, fig: React.ReactNode, from: string) =>
    <div className="kpi"><div className="kpi-label"><Icon id={icon} /><span>{label}</span></div>{fig}<div className="kpi-from">{from}</div></div>;
  const none = <div className="kpi-none">Nicio rezolvare încă</div>;
  return (
    <section aria-labelledby="kpi-h"><h2 className="sec" id="kpi-h">În tot cartierul</h2><div className="kpis">
      {tile('i-clock', 'Timp mediu de rezolvare', f.avg === null ? none : <div className="kpi-fig">{dec(f.avg)} <small>zile lucrătoare</small></div>,
        f.avg === null ? 'Apare după prima sesizare rezolvată.' : `Din ${rezolvate(f.timed)}`)}
      {tile('i-rezolvata', 'Rezolvate', <div className="kpi-fig">{pct(f.resolved, f.n)}%</div>, `${fmt(f.resolved)} din ${sesizari(f.n)}`)}
      {tile('i-alert', 'Cu termen depășit acum', <div className="kpi-fig">{fmt(f.over)}</div>, `Din ${deschise(f.open)}`)}
      {tile('i-check-square', 'Rezolvate în termen', f.timed ? <div className="kpi-fig">{fmt(f.inTime)} <small>din {fmt(f.timed)}</small></div> : none,
        f.timed ? 'Rezolvate în termenul categoriei' : 'Apare după prima sesizare rezolvată.')}
    </div></section>
  );
}

function Statuses({ f }: { f: Figures }) {
  return (
    <section aria-labelledby="st-h"><h2 className="sec" id="st-h">Pe status</h2>
      <ul className="statuses">{FILTER_STATUSES.map(st => <li key={st}><StatusBadge status={st} /><span>{fmt(f.byStatus[st])}</span></li>)}</ul>
      <p className="hint" style={{ marginTop: 'var(--space-2)' }}>Sesizările unite cu altele se numără o singură dată, la sesizarea în care au fost unite.</p></section>
  );
}

function Meter({ a, b }: { a: number; b: number }) {
  const p = pct(a, b);
  return (
    <div className="meter"><span className="val"><strong>{p}%</strong> · {fmt(a)} din {sesizari(b)}</span>
      <div className="bar" role="img" aria-label={`Rezolvate: ${fmt(a)} din ${sesizari(b)}, ${p}%`}><span style={{ width: `${p}%` }} /></div></div>
  );
}
const Avg = ({ f }: { f: Figures }) => f.avg === null ? NONE_YET : <><strong>{avgText(f.avg)}</strong> <span className="muted">· din {rezolvate(f.timed)}</span></>;
const Over = ({ f }: { f: Figures }) => f.open === 0 ? <span className="muted">Nicio sesizare deschisă</span>
  : f.over ? <><span className="badge badge-danger"><Icon id="i-alert" />Termen depășit: {fmt(f.over)}</span> <span className="muted">din {deschise(f.open)}</span></>
  : <><span className="sla-ok"><Icon id="i-clock" />Niciuna</span> <span className="muted">din {deschise(f.open)}</span></>;
const InTime = ({ f }: { f: Figures }) => f.timed === 0 ? NONE_YET : <><strong className="val">{fmt(f.inTime)}</strong> <span className="muted">din {rezolvate(f.timed)}</span></>;

function Categories({ s, desktop }: { s: Stats; desktop: boolean }) {
  const withData = s.categories.filter(c => c.n > 0), none = s.categories.filter(c => c.n === 0);
  const few = (c: CategoryFigures) => c.n < MIN_STAT_N;
  const fewText = (c: CategoryFigures) => <span className="few"><Icon id="i-hourglass" /><span>Prea puține date: {sesizari(c.n)}. Cifrele apar de la {MIN_STAT_N} sesizări.</span></span>;
  const term = (c: CategoryFigures) => `Termen: ${zile(c.slaDays)}`;
  const body = !desktop ? (
    <ul className="cats">{withData.map(c => <li key={c.name} className="cat">
      <div><div className="cat-name">{c.name}</div><div className="cat-meta">{sesizari(c.n)} · {term(c)}</div></div>
      {few(c) ? fewText(c) : <dl>
        <div><dt>Rezolvate</dt><dd><Meter a={c.resolved} b={c.n} /></dd></div>
        <div><dt>Timp mediu de rezolvare</dt><dd><Avg f={c} /></dd></div>
        <div><dt>Cu termen depășit acum</dt><dd><Over f={c} /></dd></div>
        <div><dt>Rezolvate în termen</dt><dd><InTime f={c} /></dd></div></dl>}
    </li>)}</ul>
  ) : (
    <div className="table-box"><table><caption>Calculat din {sesizari(s.total.n)}; categoriile cu cele mai multe sesizări primele.</caption>
      <thead><tr><th scope="col">Categorie</th><th scope="col">Sesizări</th><th scope="col">Rezolvate</th><th scope="col">Timp mediu de rezolvare</th>
        <th scope="col">Cu termen depășit acum</th><th scope="col">Rezolvate în termen</th></tr></thead>
      <tbody>{withData.map(c => <tr key={c.name}><th scope="row">{c.name}<div className="cat-meta">{term(c)}</div></th><td className="n">{fmt(c.n)}</td>
        {few(c) ? <td colSpan={4}>{fewText(c)}</td>
          : <><td><Meter a={c.resolved} b={c.n} /></td><td><Avg f={c} /></td><td><Over f={c} /></td><td><InTime f={c} /></td></>}</tr>)}</tbody></table></div>
  );
  return (
    <section aria-labelledby="cat-h"><h2 className="sec" id="cat-h">Pe categorii</h2><div style={{ display: 'grid', gap: 'var(--space-3)' }}>{body}
      {none.length > 0 && <div className="zero"><p><strong>Fără sesizări încă ({none.length} {none.length === 1 ? 'categorie' : 'categorii'})</strong>: prea puține date pentru statistici.</p>
        <p className="muted">{none.map(c => c.name).join(' · ')}</p></div>}</div></section>
  );
}

function How() {
  return (
    <details className="how"><summary><Icon id="i-chart" />Cum calculăm cifrele</summary><ul>
      <li><strong>Timpul de rezolvare</strong> se numără în zile lucrătoare, fără weekend și fără sărbătorile legale, de la raportare până la ultima rezolvare. Dacă o sesizare a fost redeschisă și rezolvată din nou, contează a doua rezolvare.</li>
      <li><strong>Rezolvate</strong>: din toate sesizările, inclusiv cele respinse. Sesizările unite cu altele se numără o singură dată.</li>
      <li><strong>Cu termen depășit acum</strong>: sesizările încă deschise (nouă, confirmată, în lucru) care au trecut de termenul categoriei.</li>
      <li><strong>Rezolvate în termen</strong>: sesizările rezolvate în cel mult termenul categoriei.</li>
      <li>O categorie cu mai puțin de {MIN_STAT_N} sesizări nu are cifre: ar fi prea puține ca să spună ceva.</li></ul></details>
  );
}

