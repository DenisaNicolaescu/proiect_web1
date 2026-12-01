// The views that `npm run screens` captures (Q-006, PATTERN-007 candidate). Each build part that builds a view
// adds it here with every state it can show; the screenshot is taken of the first state, and every state is
// checked for exactly one <h1>. A state reached by typing or clicking lists its steps (Bucata 8). The API is answered by scripts/fixtures.ts (Field.md, today 25 Nov 2026), so the
// screenshots need neither the server nor the database.
export interface ScreenState {
  /** short name, for the report, e.g. "implicit", "gol", "eroare" */
  name: string;
  /** path on the Vite dev server, e.g. "/issues/9" */
  path: string;
  /** what /api/** answers (scripts/fixtures.ts): the field sesizări (default), none for the filters, none at all, an error, never (loading), long texts, "unite": #1 merged into #13 (Bucata 12), "solo": the signed-in Admin is the only one (DS-013, Bucata 15) */
  api?: 'date' | 'gol' | 'nimic' | 'eroare' | 'incarcare' | 'lung' | 'unite' | 'solo';
  /** who GET /api/auth/me says is signed in (scripts/fixtures.ts); default: a vizitator */
  session?: 'vizitator' | 'cetatean' | 'neconfirmat' | 'operator' | 'admin';
  /** what is done on the page after it loads, in order, to reach a state a URL alone does not show (typing, a click).
      Playwright selectors; `wait` waits for its selector to be visible. The /api/auth answers follow what is typed (fixtures.ts). */
  steps?: Step[];
}

/** `select` picks an <option> by its text; `upload` gives a file to an <input type=file> (a path from the repo root, e.g. a mock
    photo without EXIF). Bucata 9b. */
export type Step = { fill: string; value: string } | { click: string } | { wait: string } | { select: string; label: string }
  | { upload: string; file: string };

export interface Screen {
  /** the DS- ID of docs/design/registry.yaml */
  id: string;
  states: [ScreenState, ...ScreenState[]];
}

// The steps of the report form (DS-003): a mock photo without EXIF; its pin from the fixtures' GPS; the fields of the mock's #25
const photo: Step = { upload: '#f-photo-gallery', file: 'docs/design/mocks/photos/sesizare_13.jpg' };
const pinFromPhoto: Step[] = [photo, { click: 'text=Folosește locația din poză' }, { wait: '#street-auto' }];
function report(title: string): Step[] {
  return [...pinFromPhoto, { select: '#f-cat', label: 'Salubritate' }, { select: '#f-sub', label: 'Coș de gunoi lipsă sau deteriorat' },
    { fill: '#f-title', value: title }, { fill: '#f-desc', value: 'Coșul de gunoi de pe trotuar e rupt de la prindere și stă aplecat.' },
    { fill: '#f-reper', value: 'pe trotuarul dinspre locul de joacă' }, { click: 'button[type=submit]' }];
}

// DS-006 (Bucata 15): the 14 categories of the migration with the field sesizări as counts; the model of fixtures.ts follows what a state sends
// (an SLA of 99 fails, the SLA of 20 saves). "Străzi și iluminat" opens to change its SLA, "Protecția Mediului" to be renamed, "Animale pe domeniu
// public" has a sesizare (hidden, not deleted), "Fumat în spații interzise" has none (deleted after a confirmation).
const category = (name: string) => `details.cat:has(summary[aria-label^="${name}:"])`;
const openCategory = (name: string): Step[] => [{ click: `${category(name)} > summary` }];
const sla = (value: string, submit = false): Step[] => [...openCategory('Străzi și iluminat'), { click: `${category('Străzi și iluminat')} button:has-text("Schimbă SLA")` },
  { fill: '#sla-in', value }, ...(submit ? [{ click: 'button[type=submit]' } as Step] : [])];
const newCategory = (name: string, slaDays: string, sub: string): Step[] => [{ click: 'button:has-text("Adaugă o categorie")' }, { fill: '#new-name', value: name },
  { fill: '#new-sla', value: slaDays }, { fill: '#new-sub', value: sub }, { click: 'button[type=submit]' }];
const adminScreens: Screen[] = [
  { id: 'DS-006', states: [
    { name: 'categorii', path: '/admin/categories', session: 'admin' },
    { name: 'categorie deschisă', path: '/admin/categories', session: 'admin', steps: openCategory('Străzi și iluminat') },
    { name: 'schimbă SLA', path: '/admin/categories', session: 'admin', steps: sla('20') },
    { name: 'SLA greșit', path: '/admin/categories', session: 'admin', steps: [...sla('2,5', true), { wait: '#sla-in-err' }] },
    { name: 'SLA peste 260', path: '/admin/categories', session: 'admin', steps: [...sla('300', true), { wait: '#sla-in-err' }] },
    { name: 'eroare la salvare', path: '/admin/categories', session: 'admin', steps: [...sla('99', true), { wait: '.msg-error' }] },
    { name: 'SLA salvat', path: '/admin/categories', session: 'admin', steps: [...sla('20', true), { wait: '.msg-success' }] },
    { name: 'adaugă categorie', path: '/admin/categories', session: 'admin', steps: [{ click: 'button:has-text("Adaugă o categorie")' }, { wait: '#new-name' }] },
    { name: 'nume folosit', path: '/admin/categories', session: 'admin', steps: [...newCategory('Salubritate', '10', 'Panou deteriorat sau căzut'), { wait: '#new-name-err' }] },
    { name: 'categorie adăugată', path: '/admin/categories', session: 'admin', steps: [...newCategory('Panouri publicitare', '10', 'Panou deteriorat sau căzut'), { wait: '.msg-success' }] },
    { name: 'redenumire', path: '/admin/categories', session: 'admin', steps: [...openCategory('Protecția Mediului'),
      { click: `${category('Protecția Mediului')} button:has-text("Redenumește")` }, { fill: '#rn-in', value: 'Protecția mediului' }] },
    { name: 'scoasă din formular', path: '/admin/categories', session: 'admin', steps: [...openCategory('Animale pe domeniu public'),
      { click: `${category('Animale pe domeniu public')} button:has-text("Scoate din formularul de raportare")` }, { wait: '.chip-hidden' }] },
    { name: 'șterge, confirmare', path: '/admin/categories', session: 'admin', steps: [...openCategory('Fumat în spații interzise'),
      { click: `${category('Fumat în spații interzise')} button:has-text("Șterge categoria")` }, { wait: '[role=dialog]' }] },
    { name: 'gol', path: '/admin/categories', session: 'admin', api: 'nimic' },
    { name: 'încărcare', path: '/admin/categories', session: 'admin', api: 'incarcare' },
    { name: 'eroare', path: '/admin/categories', session: 'admin', api: 'eroare' },
    { name: 'text lung', path: '/admin/categories', session: 'admin', api: 'lung', steps: [{ wait: '.cat-name' }] },
    { name: 'fără acces, operator', path: '/admin/categories', session: 'operator' },
    { name: 'fără acces, vizitator', path: '/admin/categories' },
  ] },
  // DS-013 (Bucata 15): the accounts of fixtures.ts, newest first. "Denisa N." (22 votes) becomes operator, "Radu T." goes back to cetățean,
  // "Cristina D." never gets an answer (Se salvează), "Mihai P." fails (Eroare la salvare); in "solo" the signed-in Admin is the only one
  { id: 'DS-013', states: [
    { name: 'utilizatori', path: '/admin/users', session: 'admin' },
    { name: 'căutare, un rezultat', path: '/admin/users', session: 'admin', steps: [{ fill: '#q', value: 'denisa' }, { wait: 'text=1 cont în listă' }] },
    { name: 'căutare, niciun rezultat', path: '/admin/users', session: 'admin', steps: [{ fill: '#q', value: 'popescu' }, { wait: 'text=Niciun cont nu se potrivește' }] },
    { name: 'operatori', path: '/admin/users', session: 'admin', steps: [{ click: 'button.chip:has-text("Operatori")' }] },
    { name: 'schimbă rolul, în operator', path: '/admin/users', session: 'admin', steps: [{ click: 'button[aria-label="Schimbă rolul: Denisa N."]' }, ...chooseRole('Operator')] },
    { name: 'schimbă rolul, în cetățean', path: '/admin/users', session: 'admin', steps: [{ click: 'button[aria-label="Schimbă rolul: Radu T."]' }, ...chooseRole('Cetățean')] },
    { name: 'se salvează', path: '/admin/users', session: 'admin', steps: [{ click: 'button[aria-label="Schimbă rolul: Cristina D."]' }, ...chooseRole('Operator'),
      { click: '.dialog-foot .btn-primary' }, { wait: 'button[aria-busy=true]' }] },
    { name: 'eroare la salvare', path: '/admin/users', session: 'admin', steps: [{ click: 'button[aria-label="Schimbă rolul: Mihai P."]' }, ...chooseRole('Operator'),
      { click: '.dialog-foot .btn-primary' }, { wait: '.dialog .msg-error' }] },
    { name: 'rol schimbat', path: '/admin/users', session: 'admin', steps: [{ click: 'button[aria-label="Schimbă rolul: Denisa N."]' }, ...chooseRole('Operator'),
      { click: '.dialog-foot .btn-primary' }, { wait: '.msg-success' }] },
    { name: 'singurul admin', path: '/admin/users', session: 'admin', api: 'solo' },
    { name: 'doar tu', path: '/admin/users', session: 'admin', api: 'nimic' },
    { name: 'încărcare', path: '/admin/users', session: 'admin', api: 'incarcare' },
    { name: 'eroare', path: '/admin/users', session: 'admin', api: 'eroare' },
    { name: 'text lung', path: '/admin/users', session: 'admin', api: 'lung' },
    { name: 'fără acces, cetățean', path: '/admin/users', session: 'cetatean' },
  ] },
];
function chooseRole(name: string): Step[] { return [{ click: `label.choice:has-text("${name}")` }]; }

// The steps of DS-011 (Bucata 11b): a step chosen by its card; a rejection with its reason, sent
const choose = (status: string): Step[] => [{ click: `label.choice:has-text("${status}")` }];
const reject = (reason: string): Step[] => [...choose('Respinsă'), { fill: '#reason', value: reason }, { click: '.dialog-foot .btn-primary' }];

// The steps of DS-012 (Bucata 12): the card of the primary (0: the first of the pair, 1: the second), and "Unește"
const pickPrimary = (card: 0 | 1): Step => ({ click: `label.pick >> nth=${card}` });
const mergeNow: Step[] = [{ click: '.dialog-foot .btn-primary' }];

export const screens: Screen[] = [
  ...adminScreens,
  { id: 'DS-001', states: [
    { name: 'implicit', path: '/' },
    { name: 'gol', path: '/?categorie=10&status=rezolvata', api: 'gol' },
    { name: 'nicio sesizare', path: '/', api: 'nimic' },
    { name: 'nicio sesizare, cetățean', path: '/', api: 'nimic', session: 'cetatean' },
    { name: 'incarcare', path: '/', api: 'incarcare' },
    { name: 'eroare', path: '/', api: 'eroare' },
    { name: 'text lung', path: '/', api: 'lung' },
    { name: 'cetățean în cont', path: '/', session: 'cetatean' },
    { name: 'ieșit din cont', path: '/', session: 'cetatean', steps: [{ click: 'summary' }, { click: 'text=Ieși din cont' }, { wait: '.toast' }] },
  ] },
  { id: 'DS-002', states: [
    { name: 'implicit', path: '/issues/9' },
    { name: 'negasita', path: '/issues/6' },
    { name: 'negasita, id care nu e număr', path: '/issues/abc' },
    { name: 'incarcare', path: '/issues/9', api: 'incarcare' },
    { name: 'eroare', path: '/issues/9', api: 'eroare' },
    { name: 'text lung', path: '/issues/17', api: 'lung' },
    { name: 'cetățean în cont', path: '/issues/9', session: 'cetatean' },
    // Bucata 10b: the vote, the follow and the comments; #4 is the cetățean's own, #10 fails, #12 is over the vote limit (fixtures.ts)
    { name: 'a votat', path: '/issues/9', session: 'cetatean', steps: [{ click: 'text=Mă afectează și pe mine' }, { wait: 'text=Ai votat' }] },
    { name: 'vot retras', path: '/issues/9', session: 'cetatean',
      steps: [{ click: 'text=Mă afectează și pe mine' }, { click: 'text=Retrage votul' }, { wait: 'text=Ți-ai retras votul' }] },
    { name: 'urmărești', path: '/issues/9', session: 'cetatean', steps: [{ click: 'button:text-is("Urmărește")' }, { wait: 'button:text-is("Urmărești")' }] },
    { name: 'sesizarea ta', path: '/issues/4', session: 'cetatean' },
    { name: 'cont neconfirmat', path: '/issues/9', session: 'neconfirmat' },
    { name: 'retrimis', path: '/issues/9', session: 'neconfirmat', steps: [{ click: 'text=Retrimite emailul' }, { wait: '.msg-success' }] },
    { name: 'operator', path: '/issues/9', session: 'operator' },
    { name: 'prea multe voturi', path: '/issues/12', session: 'cetatean', steps: [{ click: 'text=Mă afectează și pe mine' }, { wait: 'text=Prea multe voturi' }] },
    { name: 'votul nu s-a salvat', path: '/issues/10', session: 'cetatean', steps: [{ click: 'text=Mă afectează și pe mine' }, { wait: 'text=Nu am putut salva' }] },
    { name: 'urmărirea nu s-a salvat', path: '/issues/10', session: 'cetatean', steps: [{ click: 'button:text-is("Urmărește")' }, { wait: 'text=Nu am putut salva' }] },
    { name: 'comentariu gol', path: '/issues/9', session: 'cetatean', steps: [{ click: 'text=Trimite comentariul' }, { wait: '#c-err' }] },
    { name: 'comentariu prea lung', path: '/issues/9', session: 'cetatean', steps: [{ fill: '#c-text', value: 'Cablul e tot acolo. '.repeat(51) },
      { click: 'text=Trimite comentariul' }, { wait: '#c-err' }] },
    { name: 'comentariu publicat', path: '/issues/9', session: 'cetatean', steps: [...comment('Și eu am observat același lucru azi-dimineață.'),
      { wait: 'text=Comentariul tău a fost publicat' }] },
    { name: 'operator comentează', path: '/issues/9', session: 'operator', steps: [...comment('Am verificat la fața locului.'), { wait: '.comment' }] },
    { name: 'prea multe comentarii', path: '/issues/9', session: 'cetatean', steps: [...comment('limita: și eu am observat'), { wait: '#c-err' }] },
    { name: 'comentariul nu s-a salvat', path: '/issues/9', session: 'cetatean', steps: [...comment('eroare: și eu am observat'), { wait: 'text=Nu am putut salva' }] },
    { name: 'refuz fără text în mock', path: '/issues/9', session: 'cetatean', steps: [...comment('unita: și eu am observat'), { wait: 'text=Nu am putut salva' }] },
    // Bucata 11b: the steps in the timeline (fixtures.ts: #20 rezolvată, #22 respinsă, #18 reopened), the resolution photo, the SLA and Triaj panel
    { name: 'rezolvată', path: '/issues/20' },
    { name: 'poza de la rezolvare', path: '/issues/20', steps: [{ click: 'text=Vezi poza de la rezolvare' }, { wait: '.tab-thumb[aria-pressed=true]:has-text("La rezolvare")' }] },
    { name: 'respinsă', path: '/issues/22' },
    { name: 'redeschisă', path: '/issues/18', session: 'cetatean' },
    { name: 'redeschisă, operator', path: '/issues/18', session: 'operator' },
    // Bucata 12 (fixtures.ts): #14 has #15 and #17 as possible duplicates; in the "unite" mode #1 is merged into #13
    { name: 'posibile duplicate', path: '/issues/14', session: 'operator', steps: [{ wait: '.dup' }] },
    { name: 'fuzionată', path: '/issues/1', api: 'unite' },
    { name: 'fuzionată, operator', path: '/issues/1', api: 'unite', session: 'operator' },
    { name: 'principală, cu unirea', path: '/issues/13', api: 'unite', session: 'operator' },
    { name: 'poza din #1', path: '/issues/13', api: 'unite', steps: [{ click: '.tab-thumb:has-text("Din #1")' }, { wait: '.tab-thumb[aria-pressed=true]:has-text("Din #1")' }] },
  ] },
  // DS-004 (Bucata 11b): the queue of fixtures.ts, by SLA; the filters in the URL, the search in the client (Q-074)
  { id: 'DS-004', states: [
    { name: 'coadă', path: '/operator/triage', session: 'operator' },
    // on a phone "Filtre" opens them; on a desktop they are always open (the click lands on the category field)
    { name: 'filtre deschise', path: '/operator/triage', session: 'operator', steps: [{ click: '.filters-toggle, #f-cat' }, { wait: '#f-cat' }] },
    { name: 'închise', path: '/operator/triage?status=rezolvata&status=respinsa', session: 'operator' },
    { name: 'stradă', path: '/operator/triage?strada=Strada+Oslo', session: 'operator' },
    { name: 'căutare după titlu', path: '/operator/triage?q=groapa', session: 'operator' },
    { name: 'căutare după id', path: '/operator/triage', session: 'operator', steps: [{ fill: '#q', value: '#14' }, { wait: 'text=1 sesizare în listă' }] },
    { name: 'nimic nu se potrivește', path: '/operator/triage?q=zzz', session: 'operator' },
    { name: 'niciun status', path: '/operator/triage?status=', session: 'operator' },
    { name: 'gol', path: '/operator/triage', session: 'operator', api: 'nimic' },
    { name: 'încărcare', path: '/operator/triage', session: 'operator', api: 'incarcare' },
    { name: 'eroare', path: '/operator/triage', session: 'operator', api: 'eroare' },
    { name: 'text lung', path: '/operator/triage', session: 'operator', api: 'lung' },
    { name: 'fără acces, vizitator', path: '/operator/triage' },
    { name: 'fără acces, cetățean', path: '/operator/triage', session: 'cetatean' },
  ] },
  // DS-011 (Bucata 11b, Q-073): /issues/:id/status over the dimmed queue (?din=DS-004) or the sesizare; #13 în lucru, #20 rezolvată,
  // #21 changed meanwhile (Q-072), #3 without followers; a reason starting with "eroare" fails, with "incarcare" never answers (fixtures.ts)
  { id: 'DS-011', states: [
    { name: 'alege pasul', path: '/issues/14/status?din=DS-004', session: 'operator' },
    { name: 'din sesizare', path: '/issues/14/status', session: 'operator' },
    { name: 'fără pas ales', path: '/issues/14/status', session: 'operator', steps: [{ click: '.dialog-foot .btn-primary' }, { wait: '#step-err' }] },
    { name: 'fără motiv', path: '/issues/14/status', session: 'operator', steps: [...choose('Respinsă'), { click: '.dialog-foot .btn-primary' }, { wait: '#reason-err' }] },
    { name: 'motiv prea scurt', path: '/issues/14/status', session: 'operator', steps: [...reject('Nu'), { wait: '#reason-err' }] },
    { name: 'motiv prea lung', path: '/issues/14/status', session: 'operator', steps: [...reject('Nu am găsit problema la adresă. '.repeat(18)), { wait: '#reason-err' }] },
    { name: 'fără poză', path: '/issues/13/status', session: 'operator', steps: [...choose('Rezolvată'), { click: '.dialog-foot .btn-primary' }, { wait: '#photo-err' }] },
    { name: 'poza încărcată', path: '/issues/13/status', session: 'operator',
      steps: [...choose('Rezolvată'), { upload: '.ds-011 input[type=file]', file: 'docs/design/mocks/photos/sesizare_13.jpg' }, { wait: 'text=Poza e încărcată' }] },
    { name: 'se salvează', path: '/issues/14/status', session: 'operator', steps: [...reject('incarcare: nu e o problemă reală'), { wait: 'button[aria-busy=true]' }] },
    { name: 'succes', path: '/issues/14/status?din=DS-004', session: 'operator', steps: [...choose('În lucru'), { click: '.dialog-foot .btn-primary' }, { wait: '.msg-success' }] },
    { name: 'redeschidere', path: '/issues/20/status', session: 'operator', steps: [...choose('Confirmată'), { wait: '#reason' }] },
    { name: 'fără urmăritori', path: '/issues/3/status', session: 'operator', steps: [...choose('Confirmată'), { wait: 'text=Nu se trimite niciun email' }] },
    { name: 'eroare la salvare', path: '/issues/14/status', session: 'operator', steps: [...reject('eroare: nu e o problemă reală'), { wait: 'text=Nu am putut salva statusul' }] },
    { name: 'statusul s-a schimbat', path: '/issues/21/status', session: 'operator',
      steps: [...choose('Confirmată'), { click: '.dialog-foot .btn-primary' }, { wait: 'text=Statusul sesizării s-a schimbat între timp' }] },
    { name: 'încărcare', path: '/issues/14/status', session: 'operator', api: 'incarcare' },
    { name: 'eroare', path: '/issues/14/status', session: 'operator', api: 'eroare' },
    { name: 'text lung', path: '/issues/17/status', session: 'operator', api: 'lung', steps: [...choose('Respinsă'), { wait: '#reason' }] },
    { name: 'fără acces', path: '/issues/14/status', session: 'cetatean' },
  ] },
  // DS-012 (Bucata 12): /issues/:id/merge?cu=N and /issues/:id/unmerge over the dimmed queue (?din=DS-004) or the sesizare; #14 and #15
  // merge into a conflict (#15 was merged meanwhile), #14 and #17 fail with #17 as secondary, #1 and #13 never answer when #13 is the
  // secondary; in the "unite" mode #1 is merged into #13 (fixtures.ts)
  { id: 'DS-012', states: [
    { name: 'alege principala', path: '/issues/14/merge?cu=15', session: 'operator' },
    { name: 'din coadă', path: '/issues/14/merge?cu=15&din=DS-004', session: 'operator' },
    { name: 'previzualizare', path: '/issues/14/merge?cu=15', session: 'operator', steps: [pickPrimary(0), { wait: '#eff-h' }] },
    { name: 'se unește', path: '/issues/1/merge?cu=13', session: 'operator', steps: [pickPrimary(0), ...mergeNow, { wait: 'button[aria-busy=true]' }] },
    { name: 'unire reușită', path: '/issues/14/merge?cu=17', session: 'operator', steps: [pickPrimary(1), ...mergeNow, { wait: '.msg-success' }] },
    { name: 'deja unită', path: '/issues/14/merge?cu=15', session: 'operator', steps: [pickPrimary(0), ...mergeNow, { wait: '.msg-error' }] },
    { name: 'eroare la unire', path: '/issues/14/merge?cu=17', session: 'operator', steps: [pickPrimary(0), ...mergeNow, { wait: 'text=Nu am putut uni sesizările' }] },
    { name: 'fără duplicate', path: '/issues/13/merge?cu=16', session: 'operator' },
    { name: 'anulare', path: '/issues/1/unmerge', session: 'operator', api: 'unite' },
    { name: 'anulare reușită', path: '/issues/1/unmerge', session: 'operator', api: 'unite', steps: [{ click: '.dialog-foot .btn-primary' }, { wait: '.msg-success' }] },
    { name: 'unirea nu mai există', path: '/issues/1/unmerge', session: 'operator', steps: [{ wait: '.msg-error' }] },
    { name: 'încărcare', path: '/issues/14/merge?cu=15', session: 'operator', api: 'incarcare' },
    { name: 'eroare', path: '/issues/14/merge?cu=15', session: 'operator', api: 'eroare' },
    { name: 'text lung', path: '/issues/14/merge?cu=17', session: 'operator', api: 'lung', steps: [pickPrimary(1), { wait: '#eff-h' }] },
    { name: 'fără acces', path: '/issues/14/merge?cu=15', session: 'cetatean' },
  ] },
  // DS-005 (Bucata 16): the figures are computed in fixtures.ts from the example statuses of the mock's seed.js
  { id: 'DS-005', states: [
    { name: 'implicit', path: '/statistics' },
    { name: 'gol', path: '/statistics', api: 'nimic' },
    { name: 'gol, cetățean', path: '/statistics', api: 'nimic', session: 'cetatean' },
    { name: 'gol, operator', path: '/statistics', api: 'nimic', session: 'operator' },
    { name: 'incarcare', path: '/statistics', api: 'incarcare' },
    { name: 'eroare', path: '/statistics', api: 'eroare' },
    { name: 'text lung', path: '/statistics', api: 'lung' },
  ] },
  // DS-003 (Bucata 9b): the upload answers the GPS of the mock's duplicate pin (Strada Oslo); the report follows its title (fixtures.ts)
  { id: 'DS-003', states: [
    { name: 'formular gol', path: '/report', session: 'cetatean' },
    { name: 'câmpuri goale', path: '/report', session: 'cetatean', steps: [{ click: 'button[type=submit]' }, { wait: '.msg-error' }] },
    { name: 'încărcare poză', path: '/report', session: 'cetatean', api: 'incarcare', steps: [photo, { wait: '.progress' }] },
    { name: 'GPS din poză', path: '/report', session: 'cetatean', steps: [photo, { wait: 'text=Am găsit locația din poză' }] },
    { name: 'duplicat găsit', path: '/report', session: 'cetatean',
      steps: [...pinFromPhoto, { select: '#f-cat', label: 'Străzi și iluminat' }, { wait: '.dup' }] },
    { name: 'stradă scrisă de mână', path: '/report', session: 'cetatean',
      steps: [...pinFromPhoto, { fill: '#f-street', value: 'str picasso' }, { click: '#f-reper' }, { wait: 'text=Atinge pe Strada Picasso locul exact' }] },
    { name: 'stradă în afara ariei', path: '/report', session: 'cetatean',
      steps: [...pinFromPhoto, { fill: '#f-street', value: 'str londra' }, { click: '#f-reper' }, { wait: '#e-street' }] },
    { name: 'stradă negăsită', path: '/report', session: 'cetatean',
      steps: [...pinFromPhoto, { fill: '#f-street', value: 'Strada Florilor' }, { click: '#f-reper' }, { wait: '#e-street' }] },
    { name: 'titlu scurt', path: '/report', session: 'cetatean', steps: [...report('Gro'), { wait: '#e-title' }] },
    { name: 'se trimite', path: '/report', session: 'cetatean', steps: [...report('incarcare: coș de gunoi rupt'), { wait: 'button[aria-busy=true]' }] },
    { name: 'eroare', path: '/report', session: 'cetatean', steps: [...report('eroare: coș de gunoi rupt'), { wait: 'text=Nu am putut trimite sesizarea' }] },
    { name: 'prea multe raportări', path: '/report', session: 'cetatean', steps: [...report('limita: coș de gunoi rupt'), { wait: 'text=Ai trimis prea multe sesizări' }] },
    { name: 'succes', path: '/report', session: 'cetatean', steps: [...report('Coș de gunoi rupt pe trotuar'), { wait: 'text=a fost trimisă' }] },
    { name: 'text lung', path: '/report', session: 'cetatean', steps: [...pinFromPhoto,
      { select: '#f-cat', label: 'Trafic auto, semne de circulație și parcări' }, { select: '#f-sub', label: 'Semn de circulație lipsă sau deteriorat' },
      { fill: '#f-title', value: 'Indicatorul „Cedează trecerea” de la ieșirea din parcarea blocurilor e îndoit la pământ și nu se mai vede deloc' },
      { fill: '#f-desc', value: 'Indicatorul a fost lovit, probabil de o mașină care a manevrat în parcare, și acum stă îndoit aproape paralel cu solul, ascuns de tufișuri. Șoferii care ies din parcare nu mai știu că trebuie să cedeze trecerea.' },
      { fill: '#f-reper', value: 'La ieșirea din parcarea blocurilor dinspre Strada Michelangelo, pe trotuarul de lângă gardul viu, chiar înainte de trecere' },
      { click: '#f-anon' }] },
    { name: 'vizitator', path: '/report' },
    { name: 'cont neconfirmat', path: '/report', session: 'neconfirmat' },
    { name: 'retrimis', path: '/report', session: 'neconfirmat', steps: [{ click: 'text=Retrimite emailul' }, { wait: '.msg-success' }] },
    { name: 'operator', path: '/report', session: 'operator' },
    { name: 'renunți la sesizare', path: '/report', session: 'cetatean', steps: [{ fill: '#f-title', value: 'Groapă' }, { click: 'text=Anulează' }, { wait: '[role=alertdialog]' }] },
  ] },
  { id: 'DS-007', states: [
    { name: 'intră în cont', path: '/auth/login?din=DS-002&id=9' },
    { name: 'creează cont', path: '/auth/register' },
    { name: 'câmpuri goale', path: '/auth/login', steps: [{ click: 'button[type=submit]' }, { wait: '.field-error' }] },
    { name: 'câmpuri goale, înregistrare', path: '/auth/register', steps: [{ click: 'button[type=submit]' }, { wait: '.field-error' }] },
    { name: 'date greșite', path: '/auth/login', steps: [...login('gresit@exemplu.ro'), { wait: '.msg-error' }] },
    { name: 'email folosit', path: '/auth/register', steps: [...register('folosit@exemplu.ro'), { wait: '.field-error' }] },
    { name: 'parolă scurtă', path: '/auth/register', steps: [...register('ana.popescu@exemplu.ro', 'sibiu1'), { wait: '.field-error' }] },
    { name: 'parolă des folosită', path: '/auth/register', steps: [...register('ana.popescu@exemplu.ro', '12345678'), { wait: '.field-error' }] },
    { name: 'prea multe încercări', path: '/auth/login', steps: [...login('blocat@exemplu.ro'), { wait: '.msg-error' }] },
    { name: 'încărcare', path: '/auth/login', steps: [...login('incarcare@exemplu.ro'), { wait: 'button[aria-busy=true]' }] },
    { name: 'eroare', path: '/auth/login', steps: [...login('eroare@exemplu.ro'), { wait: '.msg-error' }] },
    { name: 'verifică-ți emailul', path: '/auth/register', steps: [...register('ana.popescu@exemplu.ro'), { wait: 'text=Verifică-ți emailul' }] },
    { name: 'retrimis', path: '/auth/login', session: 'neconfirmat', steps: [{ click: 'text=Retrimite emailul' }, { wait: '.msg-success' }] },
    { name: 'schimbă adresa', path: '/auth/login', session: 'neconfirmat', steps: [{ click: 'text=Schimbă adresa' }, { wait: '#email-new' }] },
    { name: 'adresă schimbată', path: '/auth/login', session: 'neconfirmat',
      steps: [{ click: 'text=Schimbă adresa' }, { fill: '#email-new', value: 'ana.p@exemplu.ro' }, { click: 'button[type=submit]' }, { wait: 'text=Am schimbat adresa' }] },
    { name: 'schimbă adresa prea curând', path: '/auth/login', session: 'neconfirmat',
      steps: [{ click: 'text=Schimbă adresa' }, { fill: '#email-new', value: 'curand@exemplu.ro' }, { click: 'button[type=submit]' }, { wait: '.field-error' }] },
    { name: 'link expirat', path: '/auth/login?confirmare=expirat' },
    { name: 'email confirmat', path: '/auth/login?confirmare=bun' },
    { name: 'succes, înapoi cu mesaj', path: '/auth/login?din=DS-002&id=9', steps: [...login('ana.popescu@exemplu.ro'), { wait: '.toast' }] },
    { name: 'succes, email neconfirmat', path: '/auth/login', steps: [...login('neconfirmat@exemplu.ro'), { wait: '.toast' }] },
    { name: 'text lung', path: '/auth/register',
      steps: [...register('maria-magdalena.constantinescu-dumitrescu@asociatia-proprietarilor-tineretului.ro', 'parola-exemplu', 'Maria-Magdalena Constantinescu-Dumitrescu'),
        { wait: 'text=Verifică-ți emailul' }] },
  ] },
  { id: 'DS-008', states: [
    { name: 'cere linkul', path: '/auth/reset-password' },
    { name: 'email gol', path: '/auth/reset-password', steps: [{ click: 'button[type=submit]' }, { wait: '.field-error' }] },
    { name: 'încărcare', path: '/auth/reset-password', steps: [...request('incarcare@exemplu.ro'), { wait: 'button[aria-busy=true]' }] },
    { name: 'link trimis', path: '/auth/reset-password', steps: [...request('ana.popescu@exemplu.ro'), { wait: 'text=Verifică-ți emailul' }] },
    { name: 'retrimis', path: '/auth/reset-password', steps: [...request('ana.popescu@exemplu.ro'), { click: 'text=Retrimite emailul' }, { wait: '.msg-success' }] },
    { name: 'eroare', path: '/auth/reset-password', steps: [...request('eroare@exemplu.ro'), { wait: '.msg-error' }] },
    { name: 'se verifică linkul', path: '/auth/reset-password?token=incarcare', steps: [{ wait: '.loading-note' }] },
    { name: 'parola nouă', path: '/auth/reset-password?token=bun' },
    { name: 'parolă des folosită', path: '/auth/reset-password?token=bun', steps: [...newPassword('12345678'), { wait: '.field-error' }] },
    { name: 'se salvează', path: '/auth/reset-password?token=incarcare-salvare', steps: [...newPassword('parola-noua-1'), { wait: 'button[aria-busy=true]' }] },
    { name: 'link expirat', path: '/auth/reset-password?token=expirat' },
    { name: 'succes', path: '/auth/reset-password?token=bun', steps: [...newPassword('parola-noua-1'), { wait: 'text=Parola ta e schimbată' }] },
    { name: 'text lung', path: '/auth/reset-password',
      steps: [...request('maria-magdalena.constantinescu-dumitrescu@asociatia-proprietarilor-tineretului.ro'), { wait: 'text=Verifică-ți emailul' }] },
  ] },
  // DS-009 (Bucata 14): the two tabs at /me/reports (?fila=urmarite); fixtures.ts: every field sesizare reported (and so followed), #13 anonymous, #1 merged into #13
  { id: 'DS-009', states: [
    { name: 'raportate', path: '/me/reports', session: 'cetatean', steps: [{ wait: '.row' }] },
    { name: 'urmărite', path: '/me/reports?fila=urmarite', session: 'cetatean', steps: [{ wait: '.row' }] },
    { name: 'schimbă fila', path: '/me/reports', session: 'cetatean', steps: [{ click: '#tab-urmarite' }, { wait: 'text=Raportată de tine' }] },
    { name: 'gol', path: '/me/reports', session: 'cetatean', api: 'gol' },
    { name: 'gol, urmărite', path: '/me/reports?fila=urmarite', session: 'cetatean', api: 'gol' },
    { name: 'încărcare', path: '/me/reports', session: 'cetatean', api: 'incarcare' },
    { name: 'eroare', path: '/me/reports', session: 'cetatean', api: 'eroare' },
    { name: 'text lung', path: '/me/reports', session: 'cetatean', api: 'lung', steps: [{ wait: '.row' }] },
    { name: 'cont neconfirmat', path: '/me/reports', session: 'neconfirmat' },
    { name: 'email retrimis', path: '/me/reports', session: 'neconfirmat', steps: [{ click: 'text=Retrimite emailul' }, { wait: '.msg-success' }] },
    { name: 'operator', path: '/me/reports', session: 'operator' },
    { name: 'vizitator', path: '/me/reports' },
  ] },
  // DS-010 (Bucata 14): the profile at /me/profile and the page of the unsubscribe link (the token of fixtures.ts: bun, oprit, eroare, incarcare)
  { id: 'DS-010', states: [
    { name: 'profil', path: '/me/profile', session: 'cetatean' },
    { name: 'nume salvat', path: '/me/profile', session: 'cetatean', steps: [{ fill: '#name', value: 'Ana P.' }, { click: 'text=Salvează numele' }, { wait: '.msg-success' }] },
    { name: 'nume gol', path: '/me/profile', session: 'cetatean', steps: [{ fill: '#name', value: '' }, { click: 'text=Salvează numele' }, { wait: '#name-err' }] },
    { name: 'eroare la salvare', path: '/me/profile', session: 'cetatean', steps: [{ fill: '#name', value: 'eroare' }, { click: 'text=Salvează numele' }, { wait: '.msg-error' }] },
    { name: 'parola actuală greșită', path: '/me/profile', session: 'cetatean', steps: [...changePassword('gresita', 'parola-noua-1'), { wait: '#pw-current-err' }] },
    { name: 'prea multe încercări', path: '/me/profile', session: 'cetatean', steps: [...changePassword('blocat', 'parola-noua-1'), { wait: '.msg-error' }] },
    { name: 'parolă slabă', path: '/me/profile', session: 'cetatean', steps: [...changePassword('parola-exemplu', 'sibiu1'), { wait: '#pw-new-err' }] },
    { name: 'parolă schimbată', path: '/me/profile', session: 'cetatean', steps: [...changePassword('parola-exemplu', 'parola-noua-1'), { wait: '.msg-success' }] },
    { name: 'emailuri oprite', path: '/me/profile', session: 'cetatean', steps: [{ wait: '.switch:not([disabled])' }, { click: '.switch' }, { wait: 'text=Am oprit emailurile' }] },
    { name: 'cont neconfirmat', path: '/me/profile', session: 'neconfirmat' },
    { name: 'operator', path: '/me/profile', session: 'operator' },
    { name: 'text lung', path: '/me/profile', session: 'cetatean', steps: [{ fill: '#name', value: 'Maria-Magdalena Constantinescu-Dumitrescu' }] },
    { name: 'dezabonare', path: '/unsubscribe?t=bun' },
    { name: 'dezabonare, eroare', path: '/unsubscribe?t=eroare', steps: [{ click: 'text=Oprește emailurile' }, { wait: '.msg-error' }] },
    { name: 'emailuri oprite (link)', path: '/unsubscribe?t=bun', steps: [{ click: 'text=Oprește emailurile' }, { wait: 'text=Repornește emailurile' }] },
    { name: 'emailuri repornite', path: '/unsubscribe?t=oprit', steps: [{ click: 'text=Repornește emailurile' }, { wait: 'text=Am repornit emailurile' }] },
    { name: 'link invalid', path: '/unsubscribe?t=nu-exista' },
    { name: 'link fără token', path: '/unsubscribe' },
  ] },
];

// The steps of the profile's password form (DS-010)
function changePassword(current: string, fresh: string): Step[] {
  return [{ fill: '#pw-current', value: current }, { fill: '#pw-new', value: fresh }, { click: 'text=Schimbă parola' }];
}

// The comment form of DS-002 (Bucata 10b)
function comment(text: string): Step[] {
  return [{ fill: '#c-text', value: text }, { click: 'text=Trimite comentariul' }];
}

// The steps of the account forms (DS-007, DS-008)
function login(email: string): Step[] {
  return [{ fill: '#email', value: email }, { fill: '#pw', value: 'parola-exemplu' }, { click: 'button[type=submit]' }];
}
function register(email: string, password = 'parola-exemplu', name = 'Ana Popescu'): Step[] {
  return [{ fill: '#name', value: name }, { fill: '#email', value: email }, { fill: '#pw-new', value: password }, { click: 'button[type=submit]' }];
}
function request(email: string): Step[] {
  return [{ fill: '#email', value: email }, { click: 'button[type=submit]' }];
}
function newPassword(password: string): Step[] {
  return [{ wait: '#pw-new' }, { fill: '#pw-new', value: password }, { click: 'button[type=submit]' }];
}
