// The views built so far, by route (registry.yaml): DS-001 at /, DS-002 at /issues/:id, DS-007 at /auth/login and
// /auth/register, DS-008 at /auth/reset-password, DS-003 at /report (Bucata 9b), DS-004 at /operator/triage and DS-011 at
// /issues/:id/status (Bucata 11b, Q-073), DS-012 at /issues/:id/merge and /issues/:id/unmerge (Bucata 12), DS-005 at /statistics (Bucata 16), DS-006 at /admin/categories and DS-013 at /admin/users (Bucata 15), DS-009 at /me/reports and DS-010 at /me/profile and /unsubscribe (Bucata 14). Each later build part adds its own.
import { lazy, Suspense, useEffect } from 'react';
import { IconSprite } from './components/Icon';
import { issueParam, mergeParam, navigate, statusParam, useLocation, withoutParam } from './router';
import { Auth } from './views/Auth';
import { MapList } from './views/MapList';
import { SesizareDetail } from './views/SesizareDetail';

// The views a visitor does not open first (DS-003, the staff and admin screens, statistics, profile) load their code when opened (Bucata 17)
const Report = lazy(() => import('./views/Report').then(m => ({ default: m.Report })));
const AdminCategories = lazy(() => import('./views/AdminCategories').then(m => ({ default: m.AdminCategories })));
const AdminUsers = lazy(() => import('./views/AdminUsers').then(m => ({ default: m.AdminUsers })));
const MergeDialog = lazy(() => import('./views/MergeDialog').then(m => ({ default: m.MergeDialog })));
const PasswordReset = lazy(() => import('./views/PasswordReset').then(m => ({ default: m.PasswordReset })));
const Mine = lazy(() => import('./views/Mine').then(m => ({ default: m.Mine })));
const Profile = lazy(() => import('./views/Profile').then(m => ({ default: m.Profile })));
const Statistics = lazy(() => import('./views/Statistics').then(m => ({ default: m.Statistics })));
const StatusChange = lazy(() => import('./views/StatusChange').then(m => ({ default: m.StatusChange })));
const TriageQueue = lazy(() => import('./views/TriageQueue').then(m => ({ default: m.TriageQueue })));
const Unsubscribe = lazy(() => import('./views/Unsubscribe').then(m => ({ default: m.Unsubscribe })));

const AUTH = /^\/auth\/(login|register)\/?$/;
const RESET = /^\/auth\/reset-password\/?$/;
const REPORT = /^\/report\/?$/;
const TRIAGE = /^\/operator\/triage\/?$/;
const STATISTICS = /^\/statistics\/?$/;
const ADMIN_CATEGORIES = /^\/admin\/categories\/?$/;
const ADMIN_USERS = /^\/admin\/users\/?$/;
const MINE = /^\/me\/reports\/?$/;
const PROFILE = /^\/me\/profile\/?$/;
const UNSUBSCRIBE = /^\/unsubscribe\/?$/;

export function App() {
  const { pathname, search } = useLocation();
  const issue = issueParam(pathname);
  const status = statusParam(pathname);
  const merge = mergeParam(pathname);
  const auth = AUTH.test(pathname), reset = RESET.test(pathname), report = REPORT.test(pathname), triage = TRIAGE.test(pathname), statistics = STATISTICS.test(pathname);
  const adminCategories = ADMIN_CATEGORIES.test(pathname), adminUsers = ADMIN_USERS.test(pathname);
  const mine = MINE.test(pathname), profile = PROFILE.test(pathname), unsubscribe = UNSUBSCRIBE.test(pathname);
  const known = pathname === '/' || issue !== null || status !== null || merge !== null || auth || reset || report || triage || statistics || adminCategories || adminUsers || mine || profile || unsubscribe;
  // A path no view has goes to the map (Q-054 asks what it should show)
  useEffect(() => { if (!known) navigate('/', { replace: true }); }, [known]);
  return (
    <>
      <IconSprite />
      <Suspense fallback={null}>
      {/* keyed by id: another sesizare starts from loading, never with the data of the previous one */}
      {issue !== null ? <SesizareDetail key={issue} rawId={issue} />
        : status !== null ? <StatusChange key={status} rawId={status} search={search} />
        : merge !== null ? <MergeDialog key={`${merge.kind}-${merge.id}`} rawId={merge.id} kind={merge.kind} search={search} />
        : triage ? <TriageQueue search={search} />
        : statistics ? <Statistics />
        : adminCategories ? <AdminCategories />
        : adminUsers ? <AdminUsers />
        : mine ? <Mine search={search} />
        : profile ? <Profile />
        : unsubscribe ? <Unsubscribe search={search} />
        : auth ? <Auth pathname={pathname} search={search} />
        // keyed without ?token: taking the used link out of the address (Q-057) keeps "Parola ta e schimbată" on screen
        : report ? <Report />
        : reset ? <PasswordReset key={withoutParam(search, 'token')} search={search} />
        : known ? <MapList search={search} /> : null}
      </Suspense>
    </>
  );
}
