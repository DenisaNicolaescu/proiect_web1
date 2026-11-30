// The views that `npm run screens` captures (Q-006, PATTERN-007 candidate). Each build part that builds a view
// adds it here with every state it can show; the screenshot is taken of the first state, and every state is
// checked for exactly one <h1>. The API is answered by scripts/fixtures.ts (Field.md, today 25 Nov 2026), so the
// screenshots need neither the server nor the database.
export interface ScreenState {
  /** short name, for the report, e.g. "implicit", "gol", "eroare" */
  name: string;
  /** path on the Vite dev server, e.g. "/issues/9" */
  path: string;
  /** what /api/** answers (scripts/fixtures.ts): the field sesizări (default), none, an error, never (loading), long texts */
  api?: 'date' | 'gol' | 'eroare' | 'incarcare' | 'lung';
}

export interface Screen {
  /** the DS- ID of docs/design/registry.yaml */
  id: string;
  states: [ScreenState, ...ScreenState[]];
}

export const screens: Screen[] = [
  { id: 'DS-001', states: [
    { name: 'implicit', path: '/' },
    { name: 'gol', path: '/?categorie=10&status=rezolvata', api: 'gol' },
    { name: 'incarcare', path: '/', api: 'incarcare' },
    { name: 'eroare', path: '/', api: 'eroare' },
    { name: 'text lung', path: '/', api: 'lung' },
  ] },
  { id: 'DS-002', states: [
    { name: 'implicit', path: '/issues/9' },
    { name: 'negasita', path: '/issues/6' },
    { name: 'negasita, id care nu e număr', path: '/issues/abc' },
    { name: 'incarcare', path: '/issues/9', api: 'incarcare' },
    { name: 'eroare', path: '/issues/9', api: 'eroare' },
    { name: 'text lung', path: '/issues/17', api: 'lung' },
  ] },
];
