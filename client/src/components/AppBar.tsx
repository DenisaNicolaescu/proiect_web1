// The app header of the mocks (shared.js → appbar), for a Vizitator or a signed-in account (Bucata 8). Links to views not
// built yet stay hidden until their build part (Q-050): "Sesizările mele" (DS-009,
// Bucata 14 still to build). So a signed-in account has "Hartă", "Contul meu" (DS-010) and "Ieși din cont" (Q-036), and an Operator or Admin
// also "Triere" (DS-004, Bucata 11b), and an Admin "Administrare" (DS-006, Bucata 15), marked on DS-013 too;
// on a desktop a Cetățean also has "Raportează o problemă" (Bucata 9b; D-022: not a work account). While the session is being asked, the actions stay empty, so the header does not
// show "Intră în cont" to someone already signed in.
import type { MouseEvent } from 'react';
import { SIGNED_OUT, authCall, loginHref, setUser, useSession } from '../auth';
import { Link, navigate } from '../router';
import { Icon } from './Icon';

type Current = 'DS-001' | 'DS-002' | 'DS-003' | 'DS-004' | 'DS-005' | 'DS-006' | 'DS-007' | 'DS-008' | 'DS-009' | 'DS-010' | 'DS-013';

/** `current`: the view, for aria-current and for where sign-in goes back to; `id`: the sesizare of DS-002. */
export function AppBar({ desktop, brandH1, current, id }: { desktop: boolean; brandH1: boolean; current?: Current; id?: number }) {
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const onAuth = current === 'DS-007' || current === 'DS-008'; // already on sign-in or reset: no sign-in link
  const name = brandH1 ? <h1 className="brand-name">Harta sesizărilor</h1> : <div className="brand-name">Harta sesizărilor</div>;
  const cur = (v: Current) => (v === current ? 'page' : undefined);
  const staff = !!user && user.role !== 'cetatean'; // D-022: an Operator or Admin triages
  const admin = user?.role === 'admin'; // and only an Admin administers
  const curAdmin = current === 'DS-006' || current === 'DS-013' ? 'page' : undefined; // "Administrare" stays marked on both admin screens

  // Q-036: the session ends at once, without a confirmation; the map, as vizitator, with "Ai ieșit din cont."
  const signOut = async (e: MouseEvent) => {
    e.preventDefault();
    await authCall('/logout');
    setUser(null);
    navigate('/', { toast: SIGNED_OUT });
  };
  const citizen = user?.role === 'cetatean'; // D-022
  const mineItem = <Link key="mine" href="/me/reports" aria-current={cur('DS-009')}><Icon id="i-bookmark" />Sesizările mele</Link>;
  const accountItem = <Link key="me" href="/me/profile" aria-current={cur('DS-010')}><Icon id="i-user" />Contul meu</Link>;
  const signOutItem = <a key="out" className="menu-out" href="/" onClick={signOut}><Icon id="i-login" />Ieși din cont</a>;

  // A choice in a menu closes it, also when the view stays the same (a native <details> stays open otherwise)
  const closeMenu = (e: MouseEvent) => { const d = e.currentTarget.closest('details'); if (d) d.open = false; };

  const brand = (
    <div className="brand">
      {desktop && <span className="brand-mark"><Icon id="i-map" size="lg" /></span>}
      <div className="brand-text">{name}<div className="brand-sub">Cartierul Tineretului, Sibiu</div></div>
    </div>
  );

  if (!desktop) {
    // Phone: one menu (a native <details>, PATTERN-005), from the moment the session is known: Hartă, then the account's items
    const items = user ? [...(citizen ? [mineItem] : []), accountItem, signOutItem]
      : user === null && !onAuth && current ? [<Link key="in" href={loginHref(current, id)}><Icon id="i-login" />Intră în cont</Link>] : [];
    return (
      <header className="appbar">{brand}
        <div className="actions">
          {/* the mock: "Triere" in the bar, next to the menu; the label hides under 340 px */}
          {staff && <Link className="btn btn-ghost btn-sm triage" href="/operator/triage" aria-label="Triere" aria-current={cur('DS-004')}>
            <Icon id="i-triage" /><span className="triage-label">Triere</span></Link>}
          {admin && <Link className="btn btn-ghost btn-icon" href="/admin/categories" aria-label="Administrare" aria-current={curAdmin}><Icon id="i-settings" /></Link>}
          {session.status === 'ready' && (
            <details className="menu-wrap">
              <summary className="btn btn-secondary btn-icon" aria-label={`Meniu${user ? ' și contul meu' : ''}`}><Icon id="i-menu" /></summary>
              <nav className="menu" aria-label="Meniu" onClick={closeMenu}>
                <Link href="/" aria-current={cur('DS-001')}><Icon id="i-map" />Hartă</Link>
                <Link href="/statistics" aria-current={cur('DS-005')}><Icon id="i-chart" />Statistici</Link>
                {items}
              </nav>
            </details>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="appbar">{brand}
      <nav className="nav" aria-label="Principal">
        <Link href="/" aria-current={cur('DS-001')}><Icon id="i-map" />Hartă</Link>
        <Link href="/statistics" aria-current={cur('DS-005')}><Icon id="i-chart" />Statistici</Link>
        {staff && <Link href="/operator/triage" aria-current={cur('DS-004')}><Icon id="i-triage" />Triere</Link>}
        {citizen && mineItem}
        {admin && <Link href="/admin/categories" aria-current={curAdmin}><Icon id="i-settings" />Administrare</Link>}
      </nav>
      <div className="actions">
        {user ? (<>
          {user.role === 'cetatean' && <Link className="btn btn-primary" href="/report"><Icon id="i-plus" />Raportează o problemă</Link>}
          <details className="menu-wrap">
            <summary className="avatar" aria-label="Contul meu"><Icon id="i-user" /></summary>
            <nav className="menu" aria-label="Contul meu" onClick={closeMenu}>{accountItem}{signOutItem}</nav>
          </details>
        </>) : user === null && !onAuth ? (
          // As in the mock: after sign-in, back to reporting (PATTERN-004)
          <Link className="btn btn-primary" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>
        ) : null}
      </div>
    </header>
  );
}
