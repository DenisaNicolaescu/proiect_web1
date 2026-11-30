// Phone or desktop layout (DESIGN.md → Breakpoints): the mocks draw two sizes; from Desktop (1024 px) the desktop one.
// Chosen in script, not only in CSS, because the two layouts have their <h1> in different places.
import { useSyncExternalStore } from 'react';

const query = matchMedia('(min-width: 1024px)');
const subscribe = (fn: () => void) => { query.addEventListener('change', fn); return () => query.removeEventListener('change', fn); };
export const useDesktop = () => useSyncExternalStore(subscribe, () => query.matches);
