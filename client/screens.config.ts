// The views that `npm run screens` captures (Q-006, PATTERN-007 candidate). Each build part that builds a view
// adds it here with every state it can show; the screenshot is taken of the first state, and every state is
// checked for exactly one <h1>. A state reached by typing or clicking lists its steps (Bucata 8). The API is answered by scripts/fixtures.ts (Field.md, today 25 Nov 2026), so the
// screenshots need neither the server nor the database.
export interface ScreenState {
  /** short name, for the report, e.g. "implicit", "gol", "eroare" */
  name: string;
  /** path on the Vite dev server, e.g. "/issues/9" */
  path: string;
  /** what /api/** answers (scripts/fixtures.ts): the field sesizări (default), none for the filters, none at all, an error, never (loading), long texts */
  api?: 'date' | 'gol' | 'nimic' | 'eroare' | 'incarcare' | 'lung';
  /** who GET /api/auth/me says is signed in (scripts/fixtures.ts); default: a vizitator */
  session?: 'vizitator' | 'cetatean' | 'neconfirmat' | 'operator';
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

export const screens: Screen[] = [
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
];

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
