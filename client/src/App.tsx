// The views built so far, by route (registry.yaml): DS-001 at /, DS-002 at /issues/:id. Each later build part adds its own.
import { useEffect } from 'react';
import { IconSprite } from './components/Icon';
import { issueParam, navigate, useLocation } from './router';
import { MapList } from './views/MapList';
import { SesizareDetail } from './views/SesizareDetail';

export function App() {
  const { pathname, search } = useLocation();
  const issue = issueParam(pathname);
  const known = pathname === '/' || issue !== null;
  // A path no view has goes to the map (Q-054 asks what it should show)
  useEffect(() => { if (!known) navigate('/', { replace: true }); }, [known]);
  return (
    <>
      <IconSprite />
      {/* keyed by id: another sesizare starts from loading, never with the data of the previous one */}
      {issue !== null ? <SesizareDetail key={issue} rawId={issue} /> : known ? <MapList search={search} /> : null}
    </>
  );
}
