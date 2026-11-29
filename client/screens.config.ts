// The views that `npm run screens` captures (Q-006, PATTERN-007 candidate). Each build part that builds a view
// adds it here with every state it can show; the screenshot is taken of the first state, and every state is
// checked for exactly one <h1>.
export interface ScreenState {
  /** short name, for the report, e.g. "implicit", "gol", "eroare" */
  name: string;
  /** path on the Vite dev server, e.g. "/?stare=gol" */
  path: string;
}

export interface Screen {
  /** the DS- ID of docs/design/registry.yaml */
  id: string;
  states: [ScreenState, ...ScreenState[]];
}

export const screens: Screen[] = [];
