// The views built so far, by route (registry.yaml): DS-001 at /, DS-002 at /issues/:id. Each later build part adds its own.
import { useEffect } from 'react';
import { IconSprite } from './components/Icon';
import { navigate, useLocation } from './router';
import { MapList } from './views/MapList';
import { SesizareDetail } from './views/SesizareDetail';

export function App() {
  const { pathname, search } = useLocation();
  const issue = /^\/issues\/([^/]+)\/?$/.exec(pathname);
  const known = pathname === '/' || issue !== null;
  // A path no view has goes to the map (Q-053 asks what it should show)
  useEffect(() => { if (!known) navigate('/', { replace: true }); }, [known]);
  return (
    <>
      <IconSprite />
      {issue ? <SesizareDetail rawId={decodeURIComponent(issue[1]!)} /> : known ? <MapList search={search} /> : null}
    </>
  );
}
