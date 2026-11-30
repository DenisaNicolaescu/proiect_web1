// The app header of the mocks (shared.js → appbar) for a Vizitator. Links to views not built yet are hidden until their
// build part (Q-050): "Statistici" (Bucata 16) and "Intră în cont" (Bucata 8). On a phone that leaves the brand only, so
// the menu comes back with its second item (plan assumption 7).
import { Link } from '../router';
import { Icon } from './Icon';

export function AppBar({ desktop, brandH1, current }: { desktop: boolean; brandH1: boolean; current?: 'DS-001' }) {
  const name = brandH1 ? <h1 className="brand-name">Harta sesizărilor</h1> : <div className="brand-name">Harta sesizărilor</div>;
  return (
    <header className="appbar">
      <div className="brand">
        {desktop && <span className="brand-mark"><Icon id="i-map" size="lg" /></span>}
        <div className="brand-text">{name}<div className="brand-sub">Cartierul Tineretului, Sibiu</div></div>
      </div>
      {desktop && (
        <nav className="nav" aria-label="Principal">
          <Link href="/" aria-current={current === 'DS-001' ? 'page' : undefined}><Icon id="i-map" />Hartă</Link>
        </nav>
      )}
    </header>
  );
}
