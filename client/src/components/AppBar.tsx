// The app header of the mocks (shared.js → appbar), for a Vizitator or a signed-in account (Bucata 8). Links to views not
// built yet stay hidden until their build part (Q-050): "Statistici" (Bucata 16), "Raportează o problemă" and "Sesizările
// mele" (Buckets 9, 14), "Contul meu" (Bucata 14), "Triere" (Bucata 11), "Administrare" (Bucata 15). So a signed-in account
// has "Hartă" and "Ieși din cont" (Q-036). While the session is being asked, the actions stay empty, so the header does not
// show "Intră în cont" to someone already signed in.
import type { MouseEvent } from 'react';
import { SIGNED_OUT, authCall, loginHref, setUser, useSession } from '../auth';
import { Link, navigate } from '../router';
import { Icon } from './Icon';

type Current = 'DS-001' | 'DS-002' | 'DS-007' | 'DS-008';

/** `current`: the view, for aria-current and for where sign-in goes back to; `id`: the sesizare of DS-002. */
export function AppBar({ desktop, brandH1, current, id }: { desktop: boolean; brandH1: boolean; current?: Current; id?: number }) {
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const onAuth = current === 'DS-007' || current === 'DS-008'; // already on sign-in or reset: no sign-in link
  const name = brandH1 ? <h1 className="brand-name">Harta sesizărilor</h1> : <div className="brand-name">Harta sesizărilor</div>;
  const cur = (v: Current) => (v === current ? 'page' : undefined);

  // Q-036: the session ends at once, without a confirmation; the map, as vizitator, with "Ai ieșit din cont."
  const signOut = async (e: MouseEvent) => {
    e.preventDefault();
    await authCall('/logout');
    setUser(null);
    navigate('/', { toast: SIGNED_OUT });
  };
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
    const items = user ? [signOutItem]
      : user === null && !onAuth && current ? [<Link key="in" href={loginHref(current, id)}><Icon id="i-login" />Intră în cont</Link>] : [];
    return (
      <header className="appbar">{brand}
        <div className="actions">
          {session.status === 'ready' && (
            <details className="menu-wrap">
              <summary className="btn btn-secondary btn-icon" aria-label={`Meniu${user ? ' și contul meu' : ''}`}><Icon id="i-menu" /></summary>
              <nav className="menu" aria-label="Meniu" onClick={closeMenu}>
                <Link href="/" aria-current={cur('DS-001')}><Icon id="i-map" />Hartă</Link>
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
      </nav>
      <div className="actions">
        {user ? (
          <details className="menu-wrap">
            <summary className="avatar" aria-label="Contul meu"><Icon id="i-user" /></summary>
            <nav className="menu" aria-label="Contul meu" onClick={closeMenu}>{signOutItem}</nav>
          </details>
        ) : user === null && !onAuth ? (
          // A6 of the plan: as in the mock, back to reporting, which lands on the map until Bucata 9
          <Link className="btn btn-primary" href={loginHref('DS-003')}><Icon id="i-login" />Intră în cont ca să raportezi</Link>
        ) : null}
      </div>
    </header>
  );
}
