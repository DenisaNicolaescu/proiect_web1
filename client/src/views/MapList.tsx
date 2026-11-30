// DS-001 · Hartă și listă, read-only (Bucata 6), built from docs/design/mocks/DS-001.html. The filters live in the URL
// (filters.ts); the header signs in and out (Bucata 8), with the short message over the map (Toast float, Q-028, Q-036);
// on a phone, "Raportează" (a Cetățean) or "Intră în cont ca să raportezi" (a Vizitator) floats over the map and the list (Bucata 9b, D-022). The export (Bucata 7, D-025) downloads every sesizare whatever the filters, so it shows in every state. Desktop: list and map side by side; phone: one at a time, the filters in a bottom sheet.
import 'leaflet.markercluster/dist/MarkerCluster.css';
import './MapList.css';
import L from 'leaflet';
import 'leaflet.markercluster';
import { AGE_FILTERS, FILTER_STATUSES, STATUS_NAMES, ageText, bucharestDay, plural, subName, votesText, type Category,
  type FilterStatus, type SesizareList, type SesizareListItem } from '@proiect/shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { thumbUrl, useApi } from '../api';
import { loginHref, useSession } from '../auth';
import { AppBar } from '../components/AppBar';
import { Toast } from '../components/Toast';
import { Icon } from '../components/Icon';
import { createMap, reduceMotion } from '../components/map';
import { StatusBadge, TermenBadge, statusIcon, termenAria } from '../components/Status';
import { DEFAULT_FILTERS, activeCount, apiQuery, listState, readFilters, writeFilters, type Filters, type ListState } from '../filters';
import { today } from '../format';
import { Link, navigate } from '../router';
import { useDesktop } from '../useDesktop';
import { MAP_TITLE, useTitle } from './useTitle';

const svg = (id: string) => `<svg class="i" aria-hidden="true"><use href="#${id}"/></svg>`;
const NO_ITEMS: SesizareListItem[] = []; // one array, so the map does not redraw its pins at every render
// "acum 3 zile" as text, the instant in <time datetime> for machines (review of PR #6)
const ReportedAgo = ({ i }: { i: SesizareListItem }) =>
  <time dateTime={i.reportedAt}>{ageText(bucharestDay(new Date(i.reportedAt)), today())}</time>;

// The export (D-025, D-040): plain links, so the browser downloads the file the server names
const ExportButtons = () => (
  <div className="btns">
    <a className="btn btn-secondary btn-sm" href="/api/export.csv" download aria-label="Exportă toate sesizările publice în format CSV">
      <Icon id="i-download" />CSV</a>
    <a className="btn btn-secondary btn-sm" href="/api/export.geojson" download aria-label="Exportă toate sesizările publice în format GeoJSON">
      <Icon id="i-download" />GeoJSON</a>
  </div>
);

export function MapList({ search }: { search: string }) {
  useTitle(MAP_TITLE);
  const desktop = useDesktop();
  const filters = readFilters(search);
  const query = apiQuery(filters);
  const list = useApi<SesizareList>(`/api/sesizari${query}`);
  const cats = useApi<Category[]>('/api/categories');
  const categories = cats.load.status === 'ok' ? cats.load.data : [];
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [sheet, setSheet] = useState(false);
  const [legend, setLegend] = useState<boolean | null>(null); // null: open on desktop, closed on a phone (the mock)

  const items = list.load.status === 'ok' ? list.load.data.items : [];
  const total = list.load.status === 'ok' ? list.load.data.total : 0;
  const state = listState(list.load, filters);
  const selectedItem = items.find(i => i.id === selected) ?? null;
  const setFilters = (f: Filters) => navigate(`/${writeFilters(f)}`, { replace: true });
  const back = `/${writeFilters(filters)}`;
  const legendOpen = legend ?? desktop;

  const listBody = <ListContent state={state} items={items} selected={selected} filters={filters} categories={categories}
    back={back} onChange={setFilters} onRetry={list.retry} />;
  const countLine = state === 'loading' ? 'Se încarcă…' : state === 'error' ? 'Sesizările nu sunt disponibile acum'
    : state === 'empty' ? `0 sesizări din ${total}` : `${plural(items.length, 'sesizare', 'sesizări')} în aria cartierului`; // "none": 0 sesizări în aria cartierului
  const popup = selectedItem && <Preview item={selectedItem} back={back} desktop={desktop} onClose={() => setSelected(null)} />;
  const map = <MapPane items={state === 'ok' ? items : NO_ITEMS} selected={selected} onSelect={setSelected} desktop={desktop} hidden={!desktop && view !== 'map'}
    state={state} legendOpen={legendOpen} onLegend={() => setLegend(!legendOpen)} onClear={() => setFilters(DEFAULT_FILTERS)}
    onRetry={list.retry} popup={desktop ? popup : null} />;

  if (desktop) return (
    <div className="app ds-001 is-desktop">
      <AppBar desktop brandH1={false} current="DS-001" />
      <Toast float />
      <main className="body">
        <section className="listpane" aria-labelledby="list-h">
          <div className="listhead"><h1 id="list-h">Sesizări din cartier</h1><p className="num">{countLine}</p></div>
          <FilterFields filters={filters} categories={categories} onChange={setFilters} desktop />
          <div className="scroll scroll-top">{listBody}</div>
          <div className="export"><p>Exportă toate sesizările publice</p><ExportButtons /></div>
        </section>
        {map}
      </main>
    </div>
  );

  const n = activeCount(filters);
  return (
    <div className="app ds-001 is-phone">
      <AppBar desktop={false} brandH1 current="DS-001" />
      <Toast float />
      <div className="toolbar">
        <div className="seg" role="group" aria-label="Vizualizare">
          <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><Icon id="i-map" />Hartă</button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon id="i-list" />Listă</button>
        </div>
        <button type="button" className="btn btn-secondary" aria-haspopup="dialog" aria-label={`Filtre${n ? `, ${n} active` : ''}`}
          onClick={() => setSheet(true)} id="filters-btn">
          <Icon id="i-filter" />Filtre{n > 0 && <span className="count-dot">{n}</span>}</button>
      </div>
      <main className="body">
        {view === 'list' && (
          <section className="listpane" aria-labelledby="list-h">
            <div className="listhead"><h2 id="list-h">Listă</h2><p className="num">{countLine}</p></div>
            <div className="scroll">{listBody}
              <div className="export-inline"><p>Exportă toate sesizările publice, indiferent de filtre.</p><ExportButtons /></div></div>
          </section>
        )}
        {map}
        <div className={`bottom-stack${view === 'map' ? ' over-map' : ''}`}><ReportFab />{view === 'map' && popup}</div>
      </main>
      {sheet && <FilterSheet filters={filters} categories={categories} count={state === 'ok' ? items.length : 0} onChange={setFilters}
        onClose={() => { setSheet(false); document.getElementById('filters-btn')?.focus(); }} />}
    </div>
  );
}

/* ── Filters ─────────────────────────────────────────────────────────────── */
// Desktop: category and "Raportată" side by side, then the statuses; the phone sheet: category, statuses, "Raportată" (the mock)
function FilterFields({ filters, categories, onChange, desktop = false }:
  { filters: Filters; categories: Category[]; onChange: (f: Filters) => void; desktop?: boolean }) {
  const toggle = (s: FilterStatus) =>
    onChange({ ...filters, status: filters.status.includes(s) ? filters.status.filter(x => x !== s) : [...filters.status, s] });
  const cat = (
    <label className="field"><span>Categorie</span>
      <select className="select" value={filters.categorie ?? ''}
        onChange={e => onChange({ ...filters, categorie: e.target.value ? Number(e.target.value) : null })}>
        <option value="">Toate categoriile</option>
        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
  );
  const age = (
    <label className="field"><span>Raportată</span>
      <select className="select" value={filters.raportata} onChange={e => onChange({ ...filters, raportata: e.target.value as Filters['raportata'] })}>
        {AGE_FILTERS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
      </select></label>
  );
  const status = (
    <fieldset className="field"><legend>Status</legend>
      <div className="chips">
        {FILTER_STATUSES.map(s => (
          <button key={s} type="button" className={`chip st-${s}`} aria-pressed={filters.status.includes(s)} onClick={() => toggle(s)}>
            <span className="check"><Icon id="i-check-square" /></span><Icon id={statusIcon(s)} />{STATUS_NAMES[s]}</button>
        ))}
      </div></fieldset>
  );
  if (desktop) return <div className="filters"><div className="row">{cat}{age}</div>{status}</div>;
  return <>{cat}{status}{age}</>;
}

function FilterSheet({ filters, categories, count, onChange, onClose }:
  { filters: Filters; categories: Category[]; count: number; onChange: (f: Filters) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h">
        <div className="sheet-head"><h2 id="sheet-h">Filtre</h2>
          <button ref={closeRef} type="button" className="btn btn-icon btn-ghost" aria-label="Închide filtrele" onClick={onClose}><Icon id="i-x" /></button></div>
        <div className="sheet-body"><FilterFields filters={filters} categories={categories} onChange={onChange} /></div>
        <div className="sheet-foot">
          <button type="button" className="btn btn-secondary" onClick={() => onChange(DEFAULT_FILTERS)}>Șterge filtrele</button>
          <button type="button" className="btn btn-primary num" onClick={onClose}>Arată {plural(count, 'sesizare', 'sesizări')}</button>
        </div>
      </div>
    </>
  );
}

/* ── List ────────────────────────────────────────────────────────────────── */
function ListContent({ state, items, selected, filters, categories, back, onChange, onRetry }: {
  state: ListState; items: SesizareListItem[]; selected: number | null; filters: Filters; categories: Category[]; back: string;
  onChange: (f: Filters) => void; onRetry: () => void }) {
  if (state === 'loading') return (
    <>
      <div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă sesizările…</div>
      <ul className="cards" aria-busy="true">
        {[0, 1, 2, 3].map(k => (
          <li key={k} className="sk-card" aria-hidden="true"><span className="thumb" />
            <span className="sk-lines"><span className="sk w-40" /><span className="sk w-90" /><span className="sk w-70" /><span className="sk w-55" /></span></li>
        ))}
      </ul>
    </>
  );
  if (state === 'error') return (
    <div className="msg msg-error" role="alert">
      <div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizările</div>
      <p>Verifică-ți conexiunea la internet și încearcă din nou. Dacă problema continuă, revino peste câteva minute.</p>
      <button type="button" className="btn btn-secondary" onClick={onRetry}><Icon id="i-refresh" />Încearcă din nou</button>
    </div>
  );
  if (state === 'empty') return (
    <>
      <ActiveFilters filters={filters} categories={categories} onChange={onChange} />
      <div className="msg msg-empty">
        <span className="ico"><Icon id="i-search" size="lg" /></span>
        <div className="msg-title">Nicio sesizare pentru filtrele alese</div>
        <p className="muted">Aici apar sesizările din Cartierul Tineretului care se potrivesc filtrelor. Șterge filtrele ca să le vezi pe toate.</p>
        <div className="btns"><button type="button" className="btn btn-primary" onClick={() => onChange(DEFAULT_FILTERS)}>Șterge filtrele</button></div>
      </div>
    </>
  );
  if (state === 'none') return (
    <div className="msg msg-empty">
      <span className="ico"><Icon id="i-pin" size="lg" /></span>
      <div className="msg-title">{NONE_TITLE}</div>
      <p className="muted">{NONE_TEXT}</p>
      <NoneAction />
    </div>
  );
  return <ul className="cards">{items.map(i => <Card key={i.id} item={i} current={selected === i.id} back={back} />)}</ul>;
}

// The phone's report button (the mock's fab): a Cetățean reports, a Vizitator signs in to report; none for a work account (D-022)
function ReportFab() {
  const session = useSession();
  if (session.status !== 'ready' || (session.user && session.user.role !== 'cetatean')) return null;
  return session.user
    ? <Link className="btn btn-primary fab" href="/report"><Icon id="i-plus" size="lg" />Raportează</Link>
    : <Link className="btn btn-primary fab" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>;
}

// Q-053: the area has no sesizare at all and no filter is set. A Cetățean reports, a Vizitator signs in to report (PATTERN-004),
// an Operator or Admin gets no button (D-022); none either while the session is being asked.
const NONE_TITLE = 'Nicio sesizare încă', NONE_TEXT = 'Când cineva raportează o problemă în cartier, apare aici și pe hartă.';
function NoneAction() {
  const session = useSession();
  if (session.status !== 'ready') return null;
  const { user } = session;
  if (user && user.role !== 'cetatean') return null;
  return (
    <div className="btns">
      {user ? <Link className="btn btn-primary" href="/report"><Icon id="i-plus" />Raportează o problemă</Link>
        : <Link className="btn btn-primary" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>}
    </div>
  );
}

function ActiveFilters({ filters, categories, onChange }: { filters: Filters; categories: Category[]; onChange: (f: Filters) => void }) {
  const chips: { label: string; next: Filters }[] = [];
  const cat = categories.find(c => c.id === filters.categorie);
  if (filters.categorie !== null) chips.push({ label: cat?.name ?? 'Categorie', next: { ...filters, categorie: null } });
  for (const s of filters.status) chips.push({ label: STATUS_NAMES[s], next: { ...filters, status: filters.status.filter(x => x !== s) } });
  const ageLabel = AGE_FILTERS.find(a => a.value === filters.raportata)!.label;
  if (filters.raportata !== 'oricand') chips.push({ label: ageLabel, next: { ...filters, raportata: 'oricand' } });
  if (!chips.length) return null;
  return (
    <div className="active-filters"><span>Filtre active:</span>
      {chips.map(c => (
        <button key={c.label} type="button" className="chip-rm" aria-label={`Elimină filtrul ${c.label}`} onClick={() => onChange(c.next)}>
          {c.label}<Icon id="i-x" /></button>
      ))}
    </div>
  );
}

const Thumb = ({ item, alt = '' }: { item: SesizareListItem; alt?: string }) => (
  <span className="thumb"><img src={thumbUrl(item.id)} alt={alt} loading="lazy" width={64} height={64} /></span>
);

function Card({ item: i, current, back }: { item: SesizareListItem; current: boolean; back: string }) {
  return (
    <li>
      <Link className="card" href={`/issues/${i.id}`} back={back} aria-current={current ? 'true' : undefined}
        aria-label={`Sesizarea #${i.id}: ${i.title}. ${STATUS_NAMES[i.status]}${termenAria(i.termen)}.`}>
        <Thumb item={i} />
        <span className="card-body">
          <span className="card-top"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /></span>
          <span className="card-title" title={i.title}>{i.title}</span>
          <span className="meta"><Icon id="i-tag" /><span>{i.category} · {subName(i.subcategory)}</span></span>
          <span className="meta"><Icon id="i-pin" /><span>{i.street} · <ReportedAgo i={i} /></span></span>
          <span className="card-foot"><TermenBadge termen={i.termen} /><span className="meta num"><Icon id="i-votes" /><span>{votesText(i.votes)}</span></span></span>
        </span>
      </Link>
    </li>
  );
}

function Preview({ item: i, back, desktop, onClose }: { item: SesizareListItem; back: string; desktop: boolean; onClose: () => void }) {
  return (
    <div className="popup" id={desktop ? 'map-popup' : undefined} role="dialog" aria-label={`Sesizarea #${i.id}`}>
      <div className="popup-head"><Thumb item={i} alt={`Fotografia sesizării #${i.id}`} />
        <div className="card-top popup-top"><span className="card-id">#{i.id}</span><StatusBadge status={i.status} /></div>
        <button type="button" className="close" aria-label="Închide previzualizarea" onClick={onClose}><Icon id="i-x" /></button></div>
      <h3>{i.title}</h3>
      <span className="meta"><Icon id="i-pin" /><span>{i.street} · <ReportedAgo i={i} /></span></span>
      <div className="card-foot"><TermenBadge termen={i.termen} /><span className="meta num"><Icon id="i-votes" /><span>{votesText(i.votes)}</span></span></div>
      <Link className="btn btn-primary" href={`/issues/${i.id}`} back={back}>Vezi detalii <Icon id="i-chevron" /></Link>
    </div>
  );
}

/* ── Map ─────────────────────────────────────────────────────────────────── */
function pinIcon(i: SesizareListItem, selected: boolean) {
  const late = i.termen && 'over' in i.termen ? `<span class="pin-late">${svg('i-excl')}</span>` : '';
  return L.divIcon({ className: 'pin-icon', iconSize: [44, 44], // 44 px = --size-touch, in pixels for the Leaflet API
    html: `<span class="pin st-${i.status}${selected ? ' is-selected' : ''}">${svg(statusIcon(i.status))}${late}</span>` });
}

// The pin's name and pressed state, on its element (absent while the pin sits inside a cluster)
function labelPin(marker: L.Marker, i: SesizareListItem, selected: boolean) {
  const el = marker.getElement();
  el?.setAttribute('aria-label', `Sesizarea #${i.id}, ${STATUS_NAMES[i.status]}${termenAria(i.termen)}: ${i.title}`);
  el?.setAttribute('aria-pressed', String(selected));
}

function MapPane({ items, selected, onSelect, desktop, hidden, state, legendOpen, onLegend, onClear, onRetry, popup }: {
  items: SesizareListItem[]; selected: number | null; onSelect: (id: number) => void; desktop: boolean; hidden: boolean; state: ListState;
  legendOpen: boolean; onLegend: () => void; onClear: () => void; onRetry: () => void; popup: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const ref = useRef<{ map: L.Map; area: L.GeoJSON; cluster: L.MarkerClusterGroup;
    markers: Map<number, { marker: L.Marker; item: SesizareListItem }> } | null>(null);
  const picked = useRef(false);
  const fit = () => ref.current?.map.fitBounds(ref.current.area.getBounds(), { padding: [16, 16], animate: false });

  // Desktop: the preview floats next to its pin and follows it while the map moves (the mock's placePopup)
  const placePopup = () => {
    const el = document.getElementById('map-popup'), m = ref.current;
    const i = items.find(x => x.id === selected);
    if (!el || !m || !i) return;
    const p = m.map.latLngToContainerPoint([i.lat, i.lon]), size = m.map.getSize();
    const legendEl = el.parentElement?.querySelector<HTMLElement>('.legend');
    const half = el.offsetWidth / 2, gap = 12;
    const minX = (legendEl ? legendEl.offsetLeft + legendEl.offsetWidth + gap : gap) + half;
    el.style.left = `${Math.min(size.x - half - gap - 56, Math.max(minX, p.x))}px`;
    el.style.top = `${p.y}px`;
    el.style.transform = p.y < size.y * 0.45 ? 'translate(-50%, var(--space-6))' : 'translate(-50%, calc(-100% - var(--space-6)))';
  };
  const placeRef = useRef(placePopup);
  placeRef.current = placePopup;

  useEffect(() => {
    const { map, area } = createMap(slot.current!, {});
    const cluster = L.markerClusterGroup({
      maxClusterRadius: 40, disableClusteringAtZoom: 19, showCoverageOnHover: false, animate: !reduceMotion(),
      iconCreateFunction: c => {
        const n = c.getChildCount();
        return L.divIcon({ className: 'cluster-icon', iconSize: [44, 44],
          html: `<span class="cluster" aria-hidden="true">${n.toLocaleString('ro-RO')}</span><span class="sr-only">${plural(n, 'sesizare', 'sesizări')} grupate aici. Apropie harta ca să le vezi.</span>` });
      } }).addTo(map);
    const place = () => placeRef.current();
    map.on('move zoom moveend zoomend', place);
    cluster.on('animationend', place);
    ref.current = { map, area, cluster, markers: new Map() };
    fit();
    return () => { map.remove(); ref.current = null; };
  }, []);

  // Shown again on a phone (Hartă after Listă) or the layout changed: Leaflet measures its box again
  useEffect(() => { if (!hidden) ref.current?.map.invalidateSize(); }, [hidden, desktop]);

  // The pins are built only when the list changes, all at once (addLayers); a new selection only swaps two icons (review of PR #6)
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const shown = useRef<number | null>(null); // the pin drawn as selected
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.cluster.clearLayers();
    m.markers.clear();
    const all = items.map(i => {
      const marker = L.marker([i.lat, i.lon], { icon: pinIcon(i, selectedRef.current === i.id), keyboard: true });
      marker.on('add', () => labelPin(marker, i, selectedRef.current === i.id));
      marker.on('click', () => { picked.current = true; onSelect(i.id); });
      m.markers.set(i.id, { marker, item: i });
      return marker;
    });
    m.cluster.addLayers(all);
    shown.current = selectedRef.current;
  }, [items, onSelect]);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (const id of new Set([shown.current, selected])) {
      const pin = id !== null ? m.markers.get(id) : undefined;
      if (!pin) continue;
      pin.marker.setIcon(pinIcon(pin.item, id === selected));
      labelPin(pin.marker, pin.item, id === selected); // setIcon draws a new element
    }
    shown.current = selected;
    // A pin picked on the map comes out of its cluster, and on a phone sits above the preview card
    const sel = selected !== null ? m.markers.get(selected)?.marker : undefined;
    if (sel && picked.current) {
      picked.current = false;
      if (m.cluster.getVisibleParent(sel) !== sel) m.map.setView(sel.getLatLng(), 19, { animate: false });
      if (!desktop) {
        const p = m.map.latLngToContainerPoint(sel.getLatLng()), h = m.map.getSize().y;
        if (p.y > h * 0.4) m.map.panBy([0, p.y - h * 0.3], { animate: false });
      }
    }
    placeRef.current();
  }, [items, selected, desktop]);

  return (
    <section className="mapwrap" aria-label="Harta sesizărilor din Cartierul Tineretului" hidden={hidden}>
      <div className="map-slot" ref={slot} />
      <button type="button" className="map-float legend-btn" aria-expanded={legendOpen} onClick={onLegend}><Icon id="i-layers" />Legendă</button>
      {legendOpen && (
        <div className="map-float legend" role="group" aria-label="Legendă hartă"><h3>Status</h3>
          {FILTER_STATUSES.map(s => <div key={s} className="legend-row"><span className={`pin st-${s}`} data-theme="light"><Icon id={statusIcon(s)} /></span>{STATUS_NAMES[s]}</div>)}
          <div className="legend-row"><span className="pin st-in-lucru" data-theme="light"><Icon id="i-in-lucru" /><span className="pin-late"><Icon id="i-excl" /></span></span>Termen depășit (semnul „!”)</div>
          <div className="legend-row"><span className="cluster legend-cluster" data-theme="light">3</span>Grup de sesizări</div>
          <div className="legend-row"><span className="legend-area" data-theme="light"><Icon id="i-area" size="lg" /></span>Aria cartierului</div>
        </div>
      )}
      <div className="mapctl">
        <div className="ctl-stack">
          <button type="button" aria-label="Apropie harta" onClick={() => ref.current?.map.zoomIn()}><Icon id="i-plus" /></button>
          <button type="button" aria-label="Depărtează harta" onClick={() => ref.current?.map.zoomOut()}><Icon id="i-minus" /></button>
        </div>
        <div className="ctl-stack"><button type="button" aria-label="Centrează harta pe cartier"
          onClick={() => ref.current?.map.fitBounds(ref.current.area.getBounds(), { padding: [16, 16] })}><Icon id="i-target" /></button></div>
      </div>
      <MapOverlay state={state} desktop={desktop} onClear={onClear} onRetry={onRetry} />
      {popup}
    </section>
  );
}

function MapOverlay({ state, desktop, onClear, onRetry }: { state: ListState; desktop: boolean; onClear: () => void; onRetry: () => void }) {
  if (state === 'loading') return <div className="map-status" role="status"><Icon id="i-hourglass" />Se încarcă sesizările…</div>;
  // Desktop: the full message lives in the list; the map says it in one line
  if (state === 'error' && desktop) return <div className="map-note map-note-error"><Icon id="i-alert" />Sesizările nu s-au încărcat</div>;
  if (state === 'error') return (
    <div className="map-banner msg msg-error" role="alert">
      <div className="msg-title"><Icon id="i-alert" />Nu am putut încărca sesizările</div>
      <p>Verifică-ți conexiunea și încearcă din nou.</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}><Icon id="i-refresh" />Încearcă din nou</button>
    </div>
  );
  if (state === 'empty' && desktop) return <div className="map-note"><Icon id="i-search" />Nicio sesizare pentru filtrele alese</div>;
  if (state === 'empty') return (
    <div className="map-empty msg msg-empty">
      <span className="ico"><Icon id="i-search" size="lg" /></span>
      <div className="msg-title">Nicio sesizare pentru filtrele alese</div>
      <p className="muted">Șterge filtrele ca să vezi toate sesizările din cartier.</p>
      <div className="btns"><button type="button" className="btn btn-primary" onClick={onClear}>Șterge filtrele</button></div>
    </div>
  );
  // Desktop: the full message lives in the list. Phone: on the map, without a button: the button under the map reports or signs in (the mock)
  if (state === 'none' && desktop) return <div className="map-note"><Icon id="i-pin" />{NONE_TITLE}</div>;
  if (state === 'none') return (
    <div className="map-empty msg msg-empty">
      <span className="ico"><Icon id="i-pin" size="lg" /></span>
      <div className="msg-title">{NONE_TITLE}</div>
      <p className="muted">{NONE_TEXT}</p>
    </div>
  );
  return null;
}
