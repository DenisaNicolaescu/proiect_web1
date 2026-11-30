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
  session?: 'vizitator' | 'cetatean' | 'neconfirmat';
  /** what is done on the page after it loads, in order, to reach a state a URL alone does not show (typing, a click).
      Playwright selectors; `wait` waits for its selector to be visible. The /api/auth answers follow what is typed (fixtures.ts). */
  steps?: Step[];
}

export type Step = { fill: string; value: string } | { click: string } | { wait: string };

export interface Screen {
  /** the DS- ID of docs/design/registry.yaml */
  id: string;
  states: [ScreenState, ...ScreenState[]];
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
