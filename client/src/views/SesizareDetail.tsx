// DS-002 · Detaliul sesizării, read-only, as a Vizitator (Bucata 6), built from docs/design/mocks/DS-002.html. Not here
// yet: the vote, follow and sign-in buttons (Q-050), the comments (Bucata 10, Q-051), the status history beyond
// "Sesizare trimisă" (Bucata 11), the operator panel. An id with no sesizare shows "Negăsită" (Q-052).
import './SesizareDetail.css';
import L from 'leaflet';
import { STATUS_NAMES, de, subName, type SesizareDetail as Detail } from '@proiect/shared';
import { useEffect, useRef } from 'react';
import { largeUrl, useApi } from '../api';
import { AppBar } from '../components/AppBar';
import { Toast } from '../components/Toast';
import { Icon } from '../components/Icon';
import { createMap } from '../components/map';
import { TermenBadge, StatusBadge, statusIcon } from '../components/Status';
import { coordText, dayText, timeText } from '../format';
import { Link } from '../router';
import { useDesktop } from '../useDesktop';
import { detailTitle, useTitle } from './useTitle';

const ID = /^[1-9][0-9]{0,8}$/; // the ids the server accepts (D-038); anything else is not a sesizare

export function SesizareDetail({ rawId }: { rawId: string }) {
  const desktop = useDesktop();
  const valid = ID.test(rawId);
  const { load, retry } = useApi<Detail>(valid ? `/api/sesizari/${rawId}` : null);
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
  else if (load.status === 'ok') {
    const i = load.data;
    const top = <div className="top">{backLink}</div>;
    content = desktop
      ? <div className="wrap">{top}<div className="col"><Gallery i={i} /><Head i={i} /><Facts i={i} /><Timeline i={i} /></div>
          <div className="col"><StatusPanel i={i} /><Affected i={i} /></div></div>
      : <div className="wrap">{top}<Gallery i={i} /><Head i={i} /><StatusPanel i={i} /><Affected i={i} /><Facts i={i} /><Timeline i={i} /></div>;
  }

  return (
    <div className={`app ds-002 ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-002" id={valid ? Number(rawId) : undefined} />
      <main className="page"><Toast />{content}</main>
    </div>
  );
}

// The report time as text, and in <time datetime> for machines (review of PR #6)
const When = ({ i }: { i: Detail }) => {
  const d = new Date(i.reportedAt);
  return <time dateTime={i.reportedAt}>{dayText(d)}, ora {timeText(d)}</time>;
};
const Day = ({ i }: { i: Detail }) => <time dateTime={i.reportedAt}>{dayText(new Date(i.reportedAt))}</time>;

function Gallery({ i }: { i: Detail }) {
  return (
    <section className="gallery" aria-label="Fotografii">
      <div className="photo-main"><img src={largeUrl(i.id)} alt={`Fotografia sesizării #${i.id} la raportare: ${i.title}`} /></div>
      <p className="caption">Fotografie de la raportare · <Day i={i} /></p>
    </section>
  );
}

function Head({ i }: { i: Detail }) {
  return (
    <div className="head">
      <div className="idrow"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /></div>
      <h1 className="title">{i.title}</h1>
      <p className="meta">{i.author
        ? <><Icon id="i-user" /><span>Raportată de <strong>{i.author}</strong> · <When i={i} /></span></>
        : <span><Icon id="i-user-off" /><span>Raportată anonim</span> · <When i={i} /></span>}</p>
    </div>
  );
}

function StatusPanel({ i }: { i: Detail }) {
  return (
    <section className="panel" aria-labelledby="st-h"><h2 className="sec sr-only" id="st-h">Status</h2>
      <div className={`status-now st-${i.status}`}><span className="status-ico"><Icon id={statusIcon(i.status)} size="lg" /></span>
        <div><div className="status-name">{STATUS_NAMES[i.status]}</div><div className="hint">din <Day i={i} /></div></div></div>
      {i.termen && <div className="termen"><TermenBadge termen={i.termen} />
        <span className="hint">Termenul se numără în zile lucrătoare, fără weekenduri și sărbători legale.</span></div>}
    </section>
  );
}

// The Vizitator's panel without "Intră în cont ca să votezi și să comentezi" until sign-in exists (Q-050)
function Affected({ i }: { i: Detail }) {
  const n = i.votes;
  return (
    <section className="panel" aria-labelledby="act-h"><h2 className="sec" id="act-h">Te afectează și pe tine?</h2>
      {n === 0
        ? <div className="count"><span className="muted">Niciun vot încă. Spune dacă te afectează și pe tine.</span></div>
        : <div className="count"><strong>{n.toLocaleString('ro-RO')}</strong><span className="muted">{n === 1 ? 'persoană afectată' : `${de(n)}persoane afectate`}</span></div>}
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

function Timeline({ i }: { i: Detail }) {
  return (
    <section className="panel" aria-labelledby="tl-h"><h2 className="sec" id="tl-h">Cronologie</h2>
      <ol className="tl"><li><span className="status-ico st-noua"><Icon id="i-noua" /></span><div className="tl-body">
        <span className="tl-head"><span className="tl-title">Sesizare trimisă</span></span>
        <span className="hint">{i.author ? `de ${i.author}` : 'Trimisă anonim'} · <When i={i} /></span></div></li></ol>
    </section>
  );
}
