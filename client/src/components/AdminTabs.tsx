// The tabs between the admin screens, under the page's title (shared.js → adminTabs, PATTERN-006).
import { Link } from '../router';
import { Icon } from './Icon';

export const AdminTabs = ({ current }: { current: 'DS-006' | 'DS-013' }) => (
  <nav className="admin-tabs" aria-label="Administrare">
    <Link href="/admin/categories" aria-current={current === 'DS-006' ? 'page' : undefined}><Icon id="i-tag" />Categorii și SLA</Link>
    <Link href="/admin/users" aria-current={current === 'DS-013' ? 'page' : undefined}><Icon id="i-votes" />Utilizatori și roluri</Link>
  </nav>
);
