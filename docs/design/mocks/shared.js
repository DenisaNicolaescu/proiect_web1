/* docs/design/mocks/shared.js — shared behaviour of every mock (DESIGN.md → Linking mocks).
   Load order in a mock: shared.css, then (Leaflet if the mock has a map), then seed.js and shared.js
   at the end of <body>, then the mock's own script.
   - SCREENS: every screen of registry.yaml, with its status and mock file (update it with the registry).
   - The icon sprite, text helpers, status badges and the termen / SLA texts.
   - URL parameters: rol, tema, marime are kept from one mock to the next; stare and id belong to one mock.
   - The mock control bar and the app header, the same in every mock. */

/* ── Screens (copy of docs/design/registry.yaml: id, status, roles) ──────── */
const SCREEN_GROUPS = [
  ['public', 'Public: vizitator și toate rolurile cu cont'],
  ['auth', 'Autentificare: vizitator'],
  ['cetatean', 'Cetățean'],
  ['operator', 'Operator'],
  ['admin', 'Admin'],
];
const SCREENS = [
  { id: 'DS-001', ro: 'Hartă și listă', name: 'Map & List', group: 'public', status: 'approved', file: 'DS-001.html' },
  { id: 'DS-002', ro: 'Detaliul sesizării', name: 'Sesizare Detail', group: 'public', status: 'approved', file: 'DS-002.html' },
  { id: 'DS-005', ro: 'Statistici publice', name: 'Public Statistics', group: 'public', status: 'approved', file: 'DS-005.html' },
  { id: 'DS-007', ro: 'Intră în cont și înregistrare', name: 'Sign In & Register', group: 'auth', status: 'approved', file: 'DS-007.html' },
  { id: 'DS-008', ro: 'Resetarea parolei', name: 'Password Reset', group: 'auth', status: 'approved', file: 'DS-008.html' },
  { id: 'DS-003', ro: 'Raportează o sesizare', name: 'Report a Sesizare', group: 'cetatean', status: 'approved', file: 'DS-003.html' },
  { id: 'DS-009', ro: 'Sesizările mele', name: 'My Sesizări', group: 'cetatean', status: 'approved', file: 'DS-009.html' },
  { id: 'DS-010', ro: 'Profil și notificări', name: 'Profile & Notifications', group: 'cetatean', status: 'approved', file: 'DS-010.html' },
  { id: 'DS-014', ro: 'Email grupat de notificare', name: 'Grouped Notification Email', group: 'cetatean', status: 'approved', file: 'DS-014.html' },
  { id: 'DS-004', ro: 'Coada de triaj', name: 'Triage Queue', group: 'operator', status: 'approved', file: 'DS-004.html' },
  { id: 'DS-011', ro: 'Schimbă statusul (dialog)', name: 'Status Change Dialog', group: 'operator', status: 'approved', file: 'DS-011.html' },
  { id: 'DS-012', ro: 'Unește și anulează unirea (dialog)', name: 'Merge & Unmerge Dialog', group: 'operator', status: 'approved', file: 'DS-012.html' },
  { id: 'DS-006', ro: 'Categorii și SLA', name: 'Categories & SLA', group: 'admin', status: 'approved', file: 'DS-006.html' },
  { id: 'DS-013', ro: 'Utilizatori și roluri', name: 'Users & Roles', group: 'admin', status: 'approved', file: 'DS-013.html' },
];
const screen = id => SCREENS.find(s => s.id === id);

/* ── URL parameters ──────────────────────────────────────────────────────── */
// Kept across mocks: rol, tema, marime. The URL uses Romanian values; the mocks use S.role / S.theme / S.size.
const SIZE_TO_URL = { phone: 'telefon', desktop: 'desktop' };
const SIZE_FROM_URL = { telefon: 'phone', desktop: 'desktop' };
// A role a mock does not draw falls back to the nearest one it does (an unconfirmed account is a cetățean without actions)
const ROLE_FALLBACK = { neconfirmat: 'cetatean', admin: 'operator' };
const URLP = new URLSearchParams(location.search);

/** Reads rol / tema / marime / stare from the URL into the mock's default state. */
function mockState(defaults, { roles, states } = {}) {
  const S = { ...defaults };
  let role = URLP.get('rol');
  if (role && roles && !roles.includes(role)) role = ROLE_FALLBACK[role];
  if (role && (!roles || roles.includes(role))) S.role = role;
  const theme = URLP.get('tema');
  if (theme === 'light' || theme === 'dark') S.theme = theme;
  const size = SIZE_FROM_URL[URLP.get('marime')];
  if (size) S.size = size;
  const state = URLP.get('stare');
  if (state && (!states || states.includes(state))) S.state = state;
  return S;
}

/** The parameters that travel to another mock. */
function carried(S) {
  const p = { rol: S.role, tema: S.theme, marime: SIZE_TO_URL[S.size] };
  Object.keys(p).forEach(k => p[k] === undefined && delete p[k]);
  return p;
}

/** Writes the mock's current state back into its own URL, so a reload or a shared link opens the same view. */
function syncUrl(S, extra = {}) {
  const p = new URLSearchParams({ ...carried(S), stare: S.state, ...extra });
  history.replaceState(null, '', `${location.pathname}?${p}${location.hash}`);
}

/** Link to another screen: its mock with rol / tema / marime, or index.html when it is not drawn yet. */
function mockHref(id, extra = {}) {
  const s = screen(id);
  const p = new URLSearchParams({ ...carried(typeof S === 'undefined' ? {} : S), ...extra }); // S: the mock's state
  return s && s.file ? `${s.file}?${p}` : `index.html?${p}#${id}`;
}

/* ── Icons (stroke icons, currentColor) ──────────────────────────────────── */
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-noua" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></symbol>
  <symbol id="i-confirmata" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></symbol>
  <symbol id="i-in-lucru" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
  <symbol id="i-check-square" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="17 9 10.5 15.5 7 12"/></symbol>
  <symbol id="i-image" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></symbol>
  <symbol id="i-rezolvata" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></symbol>
  <symbol id="i-respinsa" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></symbol>
  <symbol id="i-fuzionata" viewBox="0 0 24 24"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></symbol>
  <symbol id="i-excl" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="13"/><line x1="12" y1="19" x2="12.01" y2="19"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol>
  <symbol id="i-map" viewBox="0 0 24 24"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></symbol>
  <symbol id="i-list" viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></symbol>
  <symbol id="i-filter" viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></symbol>
  <symbol id="i-download" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></symbol>
  <symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/></symbol>
  <symbol id="i-user" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></symbol>
  <symbol id="i-user-off" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/><line x1="2" y1="2" x2="22" y2="22"/></symbol>
  <symbol id="i-login" viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></symbol>
  <symbol id="i-votes" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></symbol>
  <symbol id="i-refresh" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></symbol>
  <symbol id="i-camera" viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></symbol>
  <symbol id="i-layers" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></symbol>
  <symbol id="i-chevron" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></symbol>
  <symbol id="i-back" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></symbol>
  <symbol id="i-menu" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></symbol>
  <symbol id="i-hourglass" viewBox="0 0 24 24"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22"/><path d="M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/></symbol>
  <symbol id="i-triage" viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></symbol>
  <symbol id="i-chart" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></symbol>
  <symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></symbol>
  <symbol id="i-bell" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></symbol>
  <symbol id="i-mail" viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><polyline points="22 6 12 13 2 6"/></symbol>
  <symbol id="i-comment" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></symbol>
  <symbol id="i-undo" viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></symbol>
  <symbol id="i-lock" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></symbol>
  <symbol id="i-tag" viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></symbol>
  <symbol id="i-area" viewBox="0 0 24 24"><polygon points="3 7 12 3 21 8 20 18 9 21 3 15" stroke-dasharray="3 2"/></symbol>
  <symbol id="i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></symbol>
  <symbol id="i-eye-off" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></symbol>
  <symbol id="i-trash" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></symbol>
  <symbol id="i-grid" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></symbol>
</svg>`);

/* ── Text helpers ────────────────────────────────────────────────────────── */
const ic = (id, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const fmt = n => n.toLocaleString('ro-RO');
// Romanian numerals: 20+ (and round hundreds) take "de"
const de = n => (n % 100 >= 20 || (n > 0 && n % 100 === 0)) ? 'de ' : '';
const plural = (n, one, many) => n === 1 ? `1 ${one}` : `${fmt(n)} ${de(n)}${many}`;
// Primăria names its catch-all subcategory "Altele - <categorie>"; it is shown by its own name only
const subName = sub => sub.startsWith('Altele - ') ? 'Altele' : sub;

/* ── Statuses, termen and SLA ────────────────────────────────────────────── */
// The five statuses a filter offers; fuzionată is not filterable: merged pins are hidden from the map (D-005, Q-012)
const STATUS = {
  'noua':       { name: 'Nouă',       icon: 'i-noua' },
  'confirmata': { name: 'Confirmată', icon: 'i-confirmata' },
  'in-lucru':   { name: 'În lucru',   icon: 'i-in-lucru' },
  'rezolvata':  { name: 'Rezolvată',  icon: 'i-rezolvata' },
  'respinsa':   { name: 'Respinsă',   icon: 'i-respinsa' },
};
const STATUS_ALL = { ...STATUS, 'fuzionata': { name: 'Fuzionată', icon: 'i-fuzionata' } };
const statusBadge = st => `<span class="badge st-${st}">${ic(STATUS_ALL[st].icon)}${STATUS_ALL[st].name}</span>`;
const zile = n => plural(n, 'zi lucrătoare', 'zile lucrătoare');
// Vizitator and Cetățean see "termen", never "SLA" (CONTEXT.md → Termen)
const slaBadge = i => !i.sla ? '' : i.sla.over
  ? `<span class="badge badge-danger">${ic('i-alert')}Termen depășit cu ${zile(i.sla.over)}</span>`
  : `<span class="sla-ok">${ic('i-clock')}Mai ${i.sla.left === 1 ? 'este' : 'sunt'} ${zile(i.sla.left)}</span>`;
const slaText = i => !i.sla ? '' : i.sla.over ? `, termen depășit cu ${zile(i.sla.over)}` : ', în termen';
// Operator and Admin see "SLA" (CONTEXT.md → SLA în zile lucrătoare)
const slaOperatorBadge = i => !i.sla ? '' : i.sla.over
  ? `<span class="badge badge-danger">${ic('i-alert')}SLA depășit cu ${zile(i.sla.over)}</span>`
  : `<span class="sla-ok">${ic('i-clock')}SLA: mai ${i.sla.left === 1 ? 'este' : 'sunt'} ${zile(i.sla.left)}</span>`;
const votes = n => n === 0 ? 'Niciun vot încă' : plural(n, 'vot', 'voturi');

/* ── Categories (D-004: the 14 categories and subcategories of Primăria Sibiu, Interview.md; SLA in working days
   on the main category, inherited by its subcategories). Ordered by SLA, as in DS-001. ─────────────────── */
const CATEGORY_TREE = [
  { name: 'Animale pe domeniu public', sla: 3, subs: ['Câine agresiv', 'Animal fără lesă', 'Animal mort abandonat'] },
  { name: 'Salubritate', sla: 3, subs: ['Stradă murdară', 'Deșeuri abandonate', 'Coș de gunoi lipsă sau deteriorat', 'Pubele neridicate'] },
  { name: 'Utilități', sla: 5, subs: ['Capac lipsă (canalizare, telecomunicații, etc.)', 'Defecte (țevi sparte, branșament gaz, canalizare, hidranți, etc.)'] },
  { name: 'Trafic auto, semne de circulație și parcări', sla: 5, subs: ['Semn de circulație lipsă sau deteriorat', 'Semafor defect', 'Indicator poziționat greșit', 'Parcare neregulamentară', 'Vehicul abandonat'] },
  { name: 'Fumat în spații interzise', sla: 5, subs: ['Restaurant/Bar/Club/Cafenea', 'Terasă închisă', 'Administrație Publică', 'Transport Public', 'Loc de joacă', 'Instituție de învățământ'] },
  { name: 'Transport în comun', sla: 10, subs: ['Stații de autobuz', 'Autobuz'] },
  { name: 'Angajați în serviciul public', sla: 10, subs: ['Personal cu comportament abuziv', 'Personal cu comportament inadecvat'] },
  { name: 'Vandalism', sla: 15, subs: ['Bănci', 'Locuri de joacă', 'Stâlpi de iluminat', 'Semnalizare rutieră', 'Stâlpi delimitare'] },
  { name: 'Parcuri și spații verzi', sla: 15, subs: ['Spațiu verde neîngrijit', 'Lipsă iluminat', 'Alee în parc blocată', 'Loc de joacă deteriorat', 'Copac cu risc de prăbușire'] },
  { name: 'Bicicliști', sla: 15, subs: ['Pista blocată', 'Pistă deteriorată', 'Semnalizare greșită', 'Semnalizare deteriorată'] },
  { name: 'Protecția Mediului', sla: 15, subs: ['Protecția Mediului'] },
  { name: 'Străzi și iluminat', sla: 30, subs: ['Groapă', 'Stradă inundată', 'Drum înzăpezit sau înghețat', 'Copac prăbușit sau cu risc', 'Stradă blocată',
    'Iluminat public defect / lipsă', 'Capac canalizare lipsă / defect', 'Trotuar deteriorat', 'Altele - Străzi și Iluminat'] },
  { name: 'Construcții', sla: 30, subs: ['Construcție ilegală', 'Șantier neîngrădit', 'Construcție periculoasă', 'Construcție dezafectată sau abandonată'] },
  { name: 'Diverse', sla: 30, subs: ['Diverse'] },
];
const slaDays = cat => (CATEGORY_TREE.find(c => c.name === cat) || {}).sla;

/* ── Example sesizare created in DS-003 and opened in DS-002 (?id=25) ─────────────────────────────
   NOT from Field.md: every value is example data, marked "exemplu" on screen, never in the seed
   (DESIGN.md → Example data in mocks). Salubritate has no seed sesizare, so it has no possible duplicate.
   No photo: the mocks show a placeholder instead of the reporter's photo. */
const EXAMPLE_NEW = { id: 25, example: true, lat: 45.81420, lon: 24.13190, title: 'Coș de gunoi rupt pe trotuar',
  cat: 'Salubritate', sub: 'Coș de gunoi lipsă sau deteriorat', street: 'Strada Picasso', st: 'noua', sla: { left: 3 }, votes: 1,
  reper: 'pe trotuarul dinspre locul de joacă', date: '25 nov 2026', time: '10:42', desc: 'Coșul de gunoi de pe trotuar e rupt de la prindere și stă aplecat; gunoiul cade pe jos.' };
/** A sesizare by id: the seed, or the example created in DS-003. */
const findIssue = id => SEED.find(x => x.id === id) || (id === EXAMPLE_NEW.id ? EXAMPLE_NEW : null);

/* ── Mock control bar ────────────────────────────────────────────────────── */
const ROLE_LABELS = { vizitator: 'Vizitator', cetatean: 'Cetățean', neconfirmat: 'Cont neconfirmat', operator: 'Operator', admin: 'Admin' };
/**
 * Renders the control bar into <header id="mock-bar">.
 * cfg: { id: 'DS-002', states: [['success','Succes'], …], roles: ['vizitator', …] }
 * The buttons carry data-ctl (state | role | size | theme) and data-v; the mock handles the clicks.
 */
function mockBar(cfg) {
  const s = screen(cfg.id);
  const seg = (ctl, items) => `<div class="seg" data-ctl="${ctl}">${items.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
  document.getElementById('mock-bar').innerHTML = `
    <div class="mock-group"><span class="mock-id">${s.id}</span><strong>${s.ro}</strong><span class="mock-status">${s.status}</span></div>
    <div class="mock-group"><span>Stare</span>${seg('state', cfg.states)}</div>
    <div class="mock-group"><span>Rol</span>${seg('role', cfg.roles.map(r => [r, ROLE_LABELS[r]]))}</div>
    <div class="mock-group"><span>Mărime</span>${seg('size', [['phone', 'Telefon'], ['desktop', 'Desktop']])}</div>
    <div class="mock-group"><span>Temă</span>${seg('theme', [['light', 'Light'], ['dark', 'Dark']])}</div>
    <a class="mock-link" id="mock-all" href="index.html">${ic('i-grid')}Toate ecranele</a>`;
}
/** Marks the pressed buttons of the bar, applies the theme and refreshes the links that carry rol / tema / marime. */
function syncBar(S) {
  document.body.dataset.theme = S.theme;
  document.querySelectorAll('[data-ctl]').forEach(g => g.querySelectorAll('button').forEach(b =>
    b.setAttribute('aria-pressed', String(S[g.dataset.ctl] === b.dataset.v))));
  const all = document.getElementById('mock-all');
  if (all) all.href = `index.html?${new URLSearchParams(carried(S))}`;
}

/* ── App header (the same in every screen of the app) ───────────────────── */
// "Ieși din cont" (every signed-in role): ends the session and opens the map as vizitator, with "Ai ieșit din cont." (Q-036, signOutToast)
const SIGN_OUT = { rol: 'vizitator', mesaj: 'iesit' };
const signOutItem = () => `<a class="menu-out" href="${mockHref('DS-001', SIGN_OUT)}">${ic('i-login')}Ieși din cont</a>`;
const signedInRole = r => r !== 'vizitator';
// D-022: an Admin can do everything an Operator does (triage included); neither reports, votes nor follows
const triageRole = r => r === 'operator' || r === 'admin';
// D-022: only a Cetățean account reports, votes and follows (an unconfirmed one too, once confirmed: D-017); work accounts do not
const citizenRole = r => r === 'cetatean' || r === 'neconfirmat';
/**
 * S: { role, size }. current: the DS- ID of the nav item to mark. brandH1: the brand is the page's h1
 * (true on the phone map; a screen with its own h1 passes false).
 */
function appbar(S, { current = '', brandH1 = S.size === 'phone' } = {}) {
  const phone = S.size === 'phone', signedIn = signedInRole(S.role), operator = triageRole(S.role), admin = S.role === 'admin', citizen = citizenRole(S.role);
  const name = brandH1 ? '<h1 class="brand-name">Harta sesizărilor</h1>' : '<div class="brand-name">Harta sesizărilor</div>';
  const brand = `<div class="brand">${phone ? '' : `<span class="brand-mark">${ic('i-map', 'i-lg')}</span>`}
    <div class="brand-text">${name}<div class="brand-sub">Cartierul Tineretului, Sibiu</div></div></div>`;
  const cur = id => id === current ? ' aria-current="page"' : '';
  const curAdmin = ADMIN_SCREENS.includes(current) ? ' aria-current="page"' : ''; // "Administrare" leads to DS-006 and stays marked on DS-013
  if (phone) {
    // Phone: one menu (Hartă, Statistici, Sesizările mele for a Cetățean only (D-022), Contul meu / Intră în cont); the operator also gets Triere in the bar,
    // the admin also Administrare (icon only, to fit next to Triere). The menu is a native disclosure (<details>): keyboard and screen reader work as-is.
    const triage = operator ? `<a class="btn btn-ghost btn-sm triage" href="${mockHref('DS-004')}" aria-label="Triere">${ic('i-triage')}<span class="triage-label">Triere</span></a>` : '';
    const adm = admin ? `<a class="btn btn-ghost btn-icon" href="${mockHref('DS-006')}" aria-label="Administrare"${curAdmin}>${ic('i-settings')}</a>` : '';
    const item = (id, icon, label, extra) => `<a href="${mockHref(id, extra)}"${cur(id)}>${ic(icon)}${label}</a>`;
    const items = [item('DS-001', 'i-map', 'Hartă'), item('DS-005', 'i-chart', 'Statistici'), ...(signedIn
      ? [...(citizen ? [item('DS-009', 'i-bookmark', 'Sesizările mele')] : []), item('DS-010', 'i-user', 'Contul meu'), signOutItem()]
      : authScreen(current) ? [] : [item('DS-007', 'i-login', 'Intră în cont', current ? { din: current } : {})])];
    return `<header class="appbar">${brand}<div class="actions">${triage}${adm}
      <details class="menu-wrap"><summary class="btn btn-secondary btn-icon" aria-label="Meniu${signedIn ? ' și contul meu' : ''}">${ic('i-menu')}</summary>
        <nav class="menu" aria-label="Meniu">${items.join('')}</nav></details></div></header>`;
  }
  const nav = [`<a href="${mockHref('DS-001')}"${cur('DS-001')}>${ic('i-map')}Hartă</a>`, `<a href="${mockHref('DS-005')}"${cur('DS-005')}>${ic('i-chart')}Statistici</a>`];
  if (citizen) nav.push(`<a href="${mockHref('DS-009')}"${cur('DS-009')}>${ic('i-bookmark')}Sesizările mele</a>`); // D-022: not for work accounts
  if (operator) nav.push(`<a href="${mockHref('DS-004')}"${cur('DS-004')}>${ic('i-triage')}Triere</a>`);
  if (admin) nav.push(`<a href="${mockHref('DS-006')}"${curAdmin}>${ic('i-settings')}Administrare</a>`);
  const right = signedIn
    ? `${citizen ? `<a class="btn btn-primary" href="${mockHref('DS-003')}">${ic('i-plus')}Raportează o problemă</a>` : ''}<details class="menu-wrap"><summary class="avatar" aria-label="Contul meu"${cur('DS-010')}>${ic('i-user')}</summary>
        <nav class="menu" aria-label="Contul meu"><a href="${mockHref('DS-010')}"${cur('DS-010')}>${ic('i-user')}Contul meu</a>${signOutItem()}</nav></details>`
    : authScreen(current) ? '' // already on DS-007 / DS-008
    : `<a class="btn btn-primary" href="${mockHref('DS-007', { din: 'DS-003' })}">${ic('i-login')}Intră în cont ca să raportezi</a>`;
  return `<header class="appbar">${brand}<nav class="nav" aria-label="Principal">${nav.join('')}</nav><div class="actions">${right}</div></header>`;
}

/* ── Admin screens (DS-006, DS-013): only an Admin opens them (D-022) ─────────────────────────────── */
const ADMIN_SCREENS = ['DS-006', 'DS-013'];
/** The tabs between the two admin screens, under the page title. */
function adminTabs(current) {
  const tab = (id, icon, label) => `<a href="${mockHref(id)}"${id === current ? ' aria-current="page"' : ''}>${ic(icon)}${label}</a>`;
  return `<nav class="admin-tabs" aria-label="Administrare">${tab('DS-006', 'i-tag', 'Categorii și SLA')}${tab('DS-013', 'i-votes', 'Utilizatori și roluri')}</nav>`;
}

/* ── DS-006 form checks: the SLA of a category (D-021) and the name of a category or subcategory (tested in tests/) ── */
const SLA_MIN = 1, SLA_MAX = 260; // D-021: about one year of working days, the top of Primăria's range ("6 luni – 1 an")
const SLA_MSG = {
  range: `SLA-ul poate fi de cel mult ${SLA_MAX} de zile lucrătoare (cam un an). Scrie un număr între ${SLA_MIN} și ${SLA_MAX}.`,
  integer: `Scrie un număr întreg de zile lucrătoare, între ${SLA_MIN} și ${SLA_MAX} (de ex. 20).`,
  empty: `Scrie SLA-ul: un număr întreg de zile lucrătoare, între ${SLA_MIN} și ${SLA_MAX}.`,
};
/** '' when the typed SLA is valid; otherwise the message to show under the field. Over 260 and under 1 get the same message (owner, 2026-11-29). */
function slaError(text) {
  const t = String(text ?? '').trim();
  if (!t) return SLA_MSG.empty;
  if (!/^-?\d+$/.test(t)) return SLA_MSG.integer;
  const n = Number(t);
  return n < SLA_MIN || n > SLA_MAX ? SLA_MSG.range : '';
}
/** Two names are the same when they differ only by case, diacritics or spaces ("salubritate" = "Salubritate"). */
const nameKey = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** '' when the name is valid. existing: the names it must differ from (the caller leaves out the item's own name when renaming);
    what: 'categoriei' | 'subcategoriei'; takenMsg(name): the message for a name already used. */
function nameError(text, existing, what, takenMsg) {
  if (!nameKey(text)) return `Scrie numele ${what}.`;
  const hit = existing.find(n => nameKey(n) === nameKey(text));
  return hit ? takenMsg(hit) : '';
}

/* ── Working days (D-004): no weekends, no Romanian statutory holidays (Codul muncii, art. 139), Orthodox Easter by the
   Meeus Julian algorithm + 13 days (valid 1900–2099). Used by DS-005; tested in tests/workdays.test.js. ─────────────────── */
const isoDay = d => d.toISOString().slice(0, 10);
const utcDay = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const isIsoDate = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && isoDay(new Date(t + 'T00:00:00Z')) === t;
function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return new Date(utcDay(y, month, day).getTime() + 13 * 864e5);
}
const FIXED_HOLIDAYS = [[1, 1, 'Anul Nou'], [1, 2, 'Anul Nou (a doua zi)'], [1, 6, 'Boboteaza'], [1, 7, 'Sfântul Ioan Botezătorul'],
  [1, 24, 'Ziua Unirii Principatelor Române'], [5, 1, 'Ziua Muncii'], [6, 1, 'Ziua Copilului'], [8, 15, 'Adormirea Maicii Domnului'],
  [11, 30, 'Sfântul Andrei'], [12, 1, 'Ziua Națională a României'], [12, 25, 'Crăciunul'], [12, 26, 'Crăciunul (a doua zi)']];
/** The statutory holidays of year y, one row per date, by date: { date, names } (two names when two fall on one day, e.g. 1 June 2026). DS-006 shows it. */
function holidayList(y) {
  const e = orthodoxEaster(y).getTime(), off = n => isoDay(new Date(e + n * 864e5));
  const all = [...FIXED_HOLIDAYS.map(([m, d, name]) => [isoDay(utcDay(y, m, d)), name]),
    [off(-2), 'Vinerea Mare'], [off(0), 'Paștele ortodox'], [off(1), 'Paștele ortodox (a doua zi)'], [off(49), 'Rusaliile'], [off(50), 'Rusaliile (a doua zi)']];
  const byDate = new Map();
  all.forEach(([date, name]) => byDate.set(date, [...(byDate.get(date) || []), name]));
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, names]) => ({ date, names }));
}
const holidays = y => new Set(holidayList(y).map(h => h.date));
/** Working days after `from` up to and including `to` (ISO dates; the convention of seed.js: 15 → 25 nov 2026 = 8).
    A missing or invalid date throws: it must never count as 0 days. */
function workingDays(from, to) {
  if (!isIsoDate(from) || !isIsoDate(to)) throw new Error(`workingDays: dată invalidă (${from} → ${to})`);
  let n = 0;
  for (let t = new Date(from + 'T00:00:00Z').getTime() + 864e5, end = new Date(to + 'T00:00:00Z').getTime(); t <= end; t += 864e5) {
    const d = new Date(t), wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6 && !holidays(d.getUTCFullYear()).has(isoDay(d))) n++;
  }
  return n;
}
const MONTHS_RO = { ian: 1, feb: 2, mar: 3, apr: 4, mai: 5, iun: 6, iul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** "15 nov 2026" → "2026-11-15" */
const parseRo = t => { const [d, m, y] = t.split(' '); return isoDay(utcDay(Number(y), MONTHS_RO[m], Number(d))); };

/* ── Sign in returns where you were (DS-007, DS-008) ─────────────────────────────────────────────
   A link to DS-007 passes din=<DS-id> (and id for DS-002); DS-007 and DS-008 carry it from one to the other,
   and the button after sign-in goes back there, now with the signed-in role. A button that names an action
   ("Intră în cont ca să raportezi") returns to that action (DS-003). Without din: the map. */
const authScreen = id => id === 'DS-007' || id === 'DS-008';
const RETURN_LABEL = { 'DS-001': 'Înapoi la hartă', 'DS-003': 'Înapoi la raportare', 'DS-005': 'Înapoi la statistici', 'DS-009': 'Înapoi la sesizările tale', 'DS-010': 'Înapoi la contul tău' };
function authReturn() {
  const din = URLP.get('din'), id = Number(URLP.get('id'));
  let to = screen(din) && !authScreen(din) ? din : 'DS-001';
  if (to === 'DS-002' && !findIssue(id)) to = 'DS-001';
  const data = to === 'DS-002' ? { id } : {};
  return { to, params: { din: to, ...data }, label: to === 'DS-002' ? `Înapoi la sesizarea #${id}` : RETURN_LABEL[to] || 'Continuă',
    href: rol => mockHref(to, { ...data, rol }) };
}

/* ── Map parts (Leaflet, D-002; OpenStreetMap tiles, Q-005; the polygon, D-009) ── */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function osmTiles() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' });
}
const areaLayer = () => L.geoJSON(CARTIER, { style: { className: 'area' }, interactive: false });
/** Aria cartierului (D-009): is the point inside the polygon of cartier.geojson? Ray casting, no buffer. */
function insideArea(lat, lon) {
  const ring = CARTIER.features[0].geometry.coordinates[0];
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/* ── Streets (D-014): the Stradă field, its suggestions and the pin → street rule ── */
// The 16 valid streets (in the area) and the 6 known streets around it (never valid, never suggested)
const STREET_NAMES = STRAZI.features.filter(f => f.properties.in_area).map(f => f.properties.name).sort((a, b) => a.localeCompare(b, 'ro'));
const STREETS_AROUND = STRAZI.features.filter(f => !f.properties.in_area).map(f => f.properties.name);
const STREET_KEEP_M = 10; // a street chosen by hand stays if the pin is at most 10 m from it (D-013, kept in D-014)
/** Matching key: no case, no diacritics, no punctuation, no "Strada" / "Str." / "Str" / "Aleea" / "Al." prefix (D-014). */
const streetKey = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.,;:/\\-]/g, ' ')
  .replace(/^\s*(strada|str|aleea|al)\b/, '').replace(/\s+/g, ' ').trim();
// Every spelling that resolves to a street: its name and its aliases (e.g. "Botticelli" → "Strada Boticelli")
const STREET_KEYS = STRAZI.features.flatMap(f => [f.properties.name, ...(f.properties.aliases || [])]
  .map(k => ({ key: streetKey(k), name: f.properties.name, inArea: f.properties.in_area })));
/** Suggestions while typing: the valid streets whose name (or alias) contains the typed text, alphabetical. */
function streetSuggestions(text) {
  const q = streetKey(text);
  if (!q) return [];
  const names = new Set(STREET_KEYS.filter(k => k.inArea && k.key.includes(q)).map(k => k.name));
  return STREET_NAMES.filter(n => names.has(n));
}
/** The typed text, when the person leaves the field: { status: 'empty' | 'ok' | 'outside' | 'none', name }. */
function resolveStreet(text) {
  const q = streetKey(text);
  if (!q) return { status: 'empty' };
  const hit = STREET_KEYS.find(k => k.key === q);
  if (!hit) return { status: 'none' };
  return hit.inArea ? { status: 'ok', name: hit.name } : { status: 'outside', name: hit.name };
}
/** Distance in metres from a point {lat, lon} to a street (point to segment, local flat projection). */
function streetDistance(p, name) {
  const f = STRAZI.features.find(x => x.properties.name === name);
  if (!f) return Infinity;
  const r = Math.PI / 180, R = 6371000, k = Math.cos(p.lat * r);
  const xy = ([lon, lat]) => [(lon - p.lon) * r * k * R, (lat - p.lat) * r * R]; // the point is the origin
  let best = Infinity;
  for (const line of f.geometry.coordinates) for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = xy(line[i]), [bx, by] = xy(line[i + 1]), dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
/** The nearest valid street to a point: { name, d }. */
const nearestStreet = p => STREET_NAMES.map(name => ({ name, d: streetDistance(p, name) })).sort((a, b) => a.d - b.d)[0];
/** D-013 / D-014: after the pin moves, the street a person chose stays if it is at most 10 m away; otherwise the nearest one, "dedusă din pin". */
function streetForPin(p, chosen, chosenByHand) {
  if (chosen && chosenByHand && streetDistance(p, chosen) <= STREET_KEEP_M) return { name: chosen, auto: false };
  return { name: nearestStreet(p).name, auto: true };
}
const streetLayer = name => L.geoJSON(STRAZI.features.find(f => f.properties.name === name), { style: { className: 'street-hl' }, interactive: false });

/** Distance in metres between two sesizări (equirectangular; exact enough under 1 km). */
function metres(a, b) {
  const r = Math.PI / 180, R = 6371000;
  const x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
  return R * Math.hypot(x, y);
}

/* ── Operator screens (DS-004, DS-011, DS-012) ──────────────────────────────────────────────────── */
// Names here must not clash with a mock's own top-level names (DS-002 has EX, MERGE, photoSrc, duplicates)
const thumbSrc = id => `photos/sesizare_${String(id).padStart(2, '0')}.jpg`;
// Example data (not from Field.md) carries a visible tag (DESIGN.md → Example data in mocks)
const exTag = () => '<span class="ex" title="Date de exemplu, nu din Field.md">exemplu</span>';
const persoane = n => n === 1 ? '1 persoană afectată' : `${fmt(n)} ${de(n)}persoane afectate`;

/** Possible duplicates of a sesizare (D-005): same main category, under 50 m, last 30 days (all seed sesizări are from
    15 nov 2026, today in the mocks is 25 nov), nearest first. The same rule as DS-002's own duplicates(). */
const DUP_METRES = 50;
function possibleDuplicates(i, list = SEED) {
  return list.filter(x => x.id !== i.id && x.cat === i.cat && x.st !== 'fuzionata')
    .map(x => ({ ...x, d: metres(i, x) })).filter(x => x.d < DUP_METRES).sort((a, b) => a.d - b.d);
}

/** Status workflow (brief, Q-023): forward one step, respinsă from any open status, and reopening a closed one
    (rezolvată or respinsă → confirmată, with a reason). */
const NEXT_STATUS = { 'noua': ['confirmata', 'respinsa'], 'confirmata': ['in-lucru', 'respinsa'], 'in-lucru': ['rezolvata', 'respinsa'],
  'rezolvata': ['confirmata'], 'respinsa': ['confirmata'], 'fuzionata': [] };
const isClosed = st => st === 'rezolvata' || st === 'respinsa';

/* Example merge (the same pair as DS-002's MERGE): #15 into #14, same category and subcategory, Strada Picasso, 38 m.
   Every number is example data except the rule: votes are COUNT(DISTINCT user_id) over Cetățean accounts (D-005, D-022).
   The common vote and follower is the seed account that reported both sesizări (its report is its vote, Q-016). */
const EXAMPLE_MERGE = { secondary: 15, primary: 14, when: '18 nov 2026, ora 12:30' };
// Example counts per sesizare: comments as DS-002 draws them, followers as an example; 1 common voter and follower (the seed author)
const exampleComments = i => 1 + (['confirmata', 'in-lucru', 'rezolvata'].includes(i.st) ? 1 : 0) + (['in-lucru', 'rezolvata'].includes(i.st) ? 1 : 0) + (i.st === 'rezolvata' ? 1 : 0);
const EXAMPLE_FOLLOWERS = { 14: 3, 15: 2 };
const exampleFollowers = i => EXAMPLE_FOLLOWERS[i.id] || Math.max(1, Math.round(i.votes / 2));
const EXAMPLE_COMMON = 1;

/** "Nu ai acces la această pagină": what a role below the screen's own sees (D-022): an operator screen for a vizitator,
    a cetățean or an unconfirmed account; an admin screen (forAdmin) for every role but admin. */
function noAccessView(forAdmin = false) {
  return `<div class="noaccess"><div class="msg msg-empty" role="alert"><span class="ico">${ic('i-lock', 'i-lg')}</span>
    <h1 class="msg-title">Nu ai acces la această pagină</h1>
    <p class="muted">${forAdmin ? 'Pagina e doar pentru admini.' : 'Pagina e doar pentru operatori și admini.'}</p>
    <div class="btns"><a class="btn btn-primary" href="${mockHref('DS-001')}">${ic('i-map')}Mergi la hartă</a></div></div></div>`;
}

/** D-022: what an Operator or Admin sees on a Cetățean screen (DS-003, DS-009): use the separate Cetățean account; a link to the map.
    title: the page's h1, e.g. "Ca să raportezi, folosește contul tău de cetățean." */
function citizenOnlyView(title) {
  return `<div class="noaccess"><div class="msg msg-empty" role="status"><span class="ico">${ic('i-user', 'i-lg')}</span>
    <h1 class="msg-title">${title}</h1>
    <p class="muted">Contul de ${S.role === 'admin' ? 'admin' : 'operator'} e pentru triaj${S.role === 'admin' ? ' și administrare' : ''}. Pentru raportare, vot și urmărire folosești un cont separat de cetățean, pe altă adresă de email.</p>
    <div class="btns"><a class="btn btn-primary" href="${mockHref('DS-001')}">${ic('i-map')}Mergi la hartă</a></div></div></div>`;
}

/** The screen a dialog was opened from, drawn behind it, dimmed and inert: DS-004 (the queue) or DS-002 (a sesizare). */
function dialogBackdrop(S, origin, i) {
  const sk = (w, h = 'var(--space-3)') => `<span class="sk" style="width:${w}; height:${h}"></span>`;
  const rows = [1, 2, 3, 4].map(() => `<div class="sk-card"><span class="thumb"></span><div class="sk-lines">${sk('30%')}${sk('85%')}${sk('55%')}</div></div>`).join('');
  const body = origin === 'DS-004'
    ? `<div class="ghost"><div class="ghost-h">Coada de triaj</div>${rows}</div>`
    : `<div class="ghost"><span class="card-id">#${i.id}</span>${statusBadge(i.st)}<div class="ghost-h">${i.title}</div>${sk('100%', 'calc(var(--space-8) * 4)')}${sk('70%')}${sk('90%')}</div>`;
  return `<div class="behind" aria-hidden="true" inert>${appbar(S, { current: origin === 'DS-004' ? 'DS-004' : '', brandH1: false })}${body}</div><div class="scrim"></div>`;
}

/** Where a dialog goes back to (DESIGN.md → Linking mocks): the screen it was opened from, with the sesizare's id for DS-002. */
const dialogOrigin = () => URLP.get('din') === 'DS-004' ? 'DS-004' : 'DS-002';

/* ── "Ai ieșit din cont." (Q-036) ────────────────────────────────────────────────────────────────
   After "Ieși din cont" the map (DS-001) opens as vizitator with this message (?mesaj=iesit). Like "Bine ai revenit" (DS-007):
   it closes by itself after --duration-message (5 s, Q-028), the countdown pauses while the pointer is over it or it has focus,
   and × closes it at once. The mock calls signOutToast(frame) after each render; the countdown survives re-renders. */
const OUT_MSG = { on: URLP.get('mesaj') === 'iesit', left: null, start: 0, timer: null };
const msgMs = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--duration-message')) * 1000;
function closeOutMsg() { OUT_MSG.on = false; clearTimeout(OUT_MSG.timer); document.querySelectorAll('.toast-float').forEach(t => t.remove()); }
function runOutMsg() { clearTimeout(OUT_MSG.timer); OUT_MSG.start = Date.now(); OUT_MSG.timer = setTimeout(closeOutMsg, OUT_MSG.left); }
function pauseOutMsg() { if (OUT_MSG.timer) { clearTimeout(OUT_MSG.timer); OUT_MSG.timer = null; OUT_MSG.left -= Date.now() - OUT_MSG.start; } }
function signOutToast(frame) {
  const head = OUT_MSG.on && frame && frame.querySelector('.appbar');
  if (!head) return;
  if (OUT_MSG.left === null) OUT_MSG.left = msgMs();
  head.insertAdjacentHTML('afterend', `<div class="toast toast-float" role="status"><span class="toast-ico">${ic('i-rezolvata')}</span>
    <div class="toast-text"><strong>Ai ieșit din cont.</strong></div>
    <button class="btn btn-ghost btn-icon" aria-label="Închide mesajul">${ic('i-x')}</button></div>`);
  const t = frame.querySelector('.toast-float');
  const busy = () => t.matches(':hover') || t.contains(document.activeElement);
  t.querySelector('button').addEventListener('click', closeOutMsg);
  t.addEventListener('mouseenter', pauseOutMsg); t.addEventListener('focusin', pauseOutMsg);
  t.addEventListener('mouseleave', () => { if (!busy()) runOutMsg(); });
  t.addEventListener('focusout', e => { if (!t.contains(e.relatedTarget) && !t.matches(':hover')) runOutMsg(); });
  if (!OUT_MSG.timer) runOutMsg();
}
