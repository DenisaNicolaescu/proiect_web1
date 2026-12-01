// What the API answers in the screenshots (npm run screens): the 22 field sesizări of Field.md as the seed writes them
// (nouă, by "Denisa N.", the author's vote, D-027, D-036), today fixed at 25 Nov 2026 as in the mocks. The screenshots need
// neither the server nor the database: screens.ts answers /api/** with page.route (PATTERN-007).
// The "lung" state takes the long texts of docs/design/mocks/DS-001.html: example data, for the screenshot only, never seeded.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DUP_METRES, addWorkingDays, bucharestDay, nameError, nameKey, slaError, statistics, takenCategory, takenSubcategory, tidyName, termen, triageOrder,
  type AdminCategory, type AdminUser, type Category, type Comment, type Duplicate, type DuplicateCandidate, type MergePreview,
  type MergeSide, type MyListItem, type MySesizari, type NewReport, type SesizareDetail, type StatRow, type SesizareList, type Status, type StatusChange, type StatusChangeRequest, type Subcategory, type TriageQueue, type UnmergePreview } from '@proiect/shared';
import { FIELD_FILE, parseField } from '../server/src/seed/field.js';

export type ApiMode = 'date' | 'gol' | 'nimic' | 'eroare' | 'incarcare' | 'lung' | 'unite' | 'solo';
export const FIXED_NOW = new Date('2026-11-25T10:00:00Z');
const TODAY = bucharestDay(FIXED_NOW);
const MOCK_PHOTOS = fileURLToPath(new URL('../docs/design/mocks/photos/', import.meta.url));
const MIGRATION = fileURLToPath(new URL('../server/migrations/1764453600000_reference-tables.sql', import.meta.url));

// The 14 categories and their SLA, as the migration inserts them (ids in that order, Q-046)
const insert = readFileSync(MIGRATION, 'utf8').split('INSERT INTO categories (name, sla_days) VALUES')[1]!.split(';')[0]!;
const CATEGORIES: Category[] = [...insert.matchAll(/\('([^']+)', (\d+)\)/g)].map((m, k) => ({ id: k + 1, name: m[1]!, slaDays: Number(m[2]) }))
  .sort((a, b) => a.slaDays - b.slaDays || a.id - b.id);

// The subcategories, as the migration inserts them: ids in that order, each with its category (Bucata 9b)
const SUBCATEGORIES: Subcategory[] = [...readFileSync(MIGRATION, 'utf8').split('INSERT INTO subcategories (category_id, name) VALUES')[1]!.split(';')[0]!
  .matchAll(/name = '([^']+)'\), '([^']+)'\)/g)].map((m, k) => ({ id: k + 1, categoryId: CATEGORIES.find(c => c.name === m[1])!.id, name: m[2]! }));

const DETAILS: SesizareDetail[] = parseField(readFileSync(FIELD_FILE, 'utf8'))
  .sort((a, b) => b.reportedAt.getTime() - a.reportedAt.getTime() || b.id - a.id)
  .map(r => {
    const sla = CATEGORIES.find(c => c.name === r.category)!.slaDays;
    const status: Status = 'noua';
    return { id: r.id, title: r.title, status, category: r.category, subcategory: r.subcategory, street: r.street, lat: r.lat, lon: r.lon,
      reportedAt: r.reportedAt.toISOString(), termen: termen(status, addWorkingDays(bucharestDay(r.reportedAt), sla), TODAY), votes: 1,
      description: r.description, reper: r.reper, author: 'Denisa N.', photoWidth: 960, photoHeight: 1280, // the committed photos are 960 × 1280
      comments: [], viewer: null, // no comments, as the seed; the viewer follows the session (detailAnswer, Bucata 10b)
      history: [], statusSince: r.reportedAt.toISOString(), triage: null, // nouă without steps, as the seed (Bucata 11)
      mergedInto: null, merges: [] };
  });

const LONG: Partial<SesizareDetail>[] = [
  { id: 17, title: 'Cablu electric întins peste trotuar între proprietate și un autoturism parcat, fără protecție, cu pericol de împiedicare și electrocutare', status: 'confirmata', termen: { left: 22 }, votes: 1248 },
  { id: 9, street: 'Intersecția Strada Orhideelor cu Strada Lisabona', status: 'in-lucru', termen: { over: 48 }, votes: 36 },
  { id: 16, title: 'Groapa cu nisip din locul de joacă neîngrijită, cu deșeuri și buruieni și vegetație crescută', termen: { left: 7 }, votes: 214 },
  { id: 12, category: 'Trafic auto, semne de circulație și parcări', subcategory: 'Semn de circulație lipsă sau deteriorat', votes: 0, termen: { over: 12 } },
  { id: 20, title: 'Autoutilitară parcată pe trotuar în intersecție, făcând asigurarea șoferilor aproape imposibilă', status: 'respinsa', termen: null },
];
// The comments of #17 in the long state: the mock's example texts, oldest first, one of them long (Q-066)
const MORE = ['Și eu m-am împiedicat aseară de cablu.', 'Problema e tot acolo și astăzi, la prânz.',
  'Am vorbit cu vecinii de pe stradă: toți ocolesc porțiunea pe carosabil, inclusiv cei cu cărucioare, pentru că pe trotuar nu se mai poate trece în siguranță, mai ales seara când nu se vede nimic.',
  'Mulțumim pentru actualizare.', 'Când se intervine?', 'Am atașat detalii în descriere.'];
const at = (day: number, k = 0) => new Date(Date.UTC(2026, 10, day, 8, 15 + k)).toISOString();
const LONG_COMMENTS: Comment[] = [
  { id: 1, author: 'Denisa N.', byOperator: false, text: 'Am trecut din nou pe aici azi: problema e tot acolo.', createdAt: at(16) },
  { id: 2, author: 'Operator', byOperator: true, text: 'Am verificat la fața locului și am confirmat sesizarea. Mulțumim!', createdAt: at(17) },
  ...Array.from({ length: 13 }, (_, k) => ({ id: k + 3, author: k % 3 === 2 ? 'Operator' : 'Denisa N.', byOperator: k % 3 === 2, text: MORE[k % MORE.length]!,
    createdAt: at(17 + Math.floor(k / 2), k + 1) })),
];
LONG[0]!.comments = LONG_COMMENTS;
const longItems = () => LONG.map(l => ({ ...DETAILS.find(d => d.id === l.id)!, ...l }));
const item = ({ description: _d, reper: _r, author: _a, ...rest }: SesizareDetail) => rest;

export type Answer = { status: number; json?: unknown } | { file: string };

// Bucata 8: /api/auth. The session of a state (screens.config.ts `session`), and answers that follow what the state types,
// so the steps of a state reach it without a server: these emails, passwords and tokens are example values of the mocks.
export type SessionMode = 'vizitator' | 'cetatean' | 'neconfirmat' | 'operator' | 'admin';
export type ApiRequest = { method: string; body: Record<string, unknown>; session: SessionMode };
const ANA = { id: 101, name: 'Ana Popescu', email: 'ana.popescu@exemplu.ro', role: 'cetatean', confirmed: true };
const IOANA = { id: 1, name: 'Ioana M.', email: 'ioana.m@exemplu.ro', confirmed: true }; // the signed-in Admin of the admin screens (Bucata 15)
const refuse = (status: number, code: string, message = '') => ({ status, json: { statusCode: status, code, message } });

function authAnswer(path: string, { method, body, session }: ApiRequest): Answer | null {
  const email = String(body.email ?? ''), password = String(body.password ?? ''), token = String(body.token ?? '');
  if (email.startsWith('incarcare@') || token.startsWith('incarcare') || path === '/api/auth/reset/incarcare') return null;
  if (email.startsWith('eroare@')) return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (path === '/api/auth/me') return { status: 200, json: { user: session === 'vizitator' ? null
    : session === 'operator' ? { ...ANA, role: 'operator' } : session === 'admin' ? { ...IOANA, role: 'admin' } : { ...ANA, confirmed: session === 'cetatean' } } };
  if (path === '/api/auth/login') {
    if (email.startsWith('gresit@')) return refuse(401, 'wrong_credentials', 'Emailul sau parola nu se potrivesc.');
    if (email.startsWith('blocat@')) return refuse(429, 'too_many_attempts', 'Prea multe încercări. Încearcă din nou peste 10 minute.');
    return { status: 200, json: { user: { ...ANA, confirmed: !email.startsWith('neconfirmat@') } } };
  }
  if (path === '/api/auth/register') {
    if (email.startsWith('folosit@')) return refuse(409, 'email_used');
    if (password === '12345678') return refuse(400, 'password_common');
    return { status: 201, json: { user: { ...ANA, name: String(body.name ?? ANA.name), email, confirmed: false } } };
  }
  if (path === '/api/auth/confirm') return token.startsWith('expirat') ? refuse(410, 'link_expired') : { status: 200, json: { confirmed: true } };
  if (path.startsWith('/api/auth/reset/') && method === 'GET')
    return path.slice('/api/auth/reset/'.length).startsWith('expirat') ? refuse(410, 'link_expired') : { status: 200, json: { email: ANA.email } };
  if (path === '/api/auth/reset') return password === '12345678' ? refuse(400, 'password_common') : { status: 204 };
  if (path === '/api/auth/email' && email.startsWith('curand@')) return refuse(429, 'too_soon', 'Poți trimite un link nou peste 60 de secunde.');
  if (path === '/api/auth/email') return { status: 200, json: { user: { ...ANA, email, confirmed: false } } };
  // Bucata 14 (DS-010): the profile follows what a state types: a name "eroare" fails and an empty one is refused; the current password
  // "gresita" is wrong, "blocat" is the limit of Q-035, "incarcare" never answers; "12345678" is a very common new one
  if (path === '/api/auth/profile' && method === 'GET') return { status: 200, json: { notify: true } };
  if (path === '/api/auth/profile') {
    const name = String(body.name ?? '').trim();
    if (name === 'eroare') return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
    return name ? { status: 200, json: { user: { ...ANA, name, confirmed: session !== 'neconfirmat' } } } : refuse(400, 'name', 'Scrie numele contului.');
  }
  if (path === '/api/auth/notify') return { status: 200, json: { notify: body.notify === true } };
  if (path === '/api/auth/password') {
    const current = String(body.current ?? '');
    if (current.startsWith('incarcare')) return null;
    if (current === 'gresita') return refuse(401, 'wrong_credentials', 'Parola actuală nu e corectă.');
    if (current === 'blocat') return refuse(429, 'too_many_attempts', 'Prea multe încercări. Încearcă din nou peste 10 minute.');
    if (current === 'eroare') return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
    return String(body.password ?? '') === '12345678' ? refuse(400, 'password_common') : { status: 204 };
  }
  if (['/api/auth/reset/request', '/api/auth/confirm/resend', '/api/auth/logout'].includes(path)) return { status: 204 };
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
}

// Bucata 14: the unsubscribe page of DS-010. The token of the link: "bun" is a person with the emails on, "oprit" one with them off,
// "incarcare" never answers, "eroare" fails to save (the check still answers), anything else does not exist.
function unsubscribeAnswer(path: string, { method, body }: ApiRequest): Answer | null {
  const token = method === 'GET' ? decodeURIComponent(path.slice('/api/unsubscribe/'.length)) : String(body.token ?? '');
  if (token.startsWith('incarcare')) return null;
  if (!['bun', 'oprit', 'eroare'].includes(token)) return { status: 404, json: { statusCode: 404, code: 'invalid_link', message: 'Linkul nu e valid.' } };
  if (method === 'GET') return { status: 200, json: { notify: token !== 'oprit' } };
  return token === 'eroare' ? { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } } : { status: 200, json: { notify: body.notify === true } };
}

// Bucata 9b: reporting on DS-003. The upload answers the preview of a field photo and, as the example GPS of the mock, its duplicate
// pin on Strada Oslo; the report follows its title ("eroare…", "limita…", "incarcare…"), as the account forms follow the email.
const DUP_PIN = { lat: 45.81445, lon: 24.13315 };
const PREVIEW = `data:image/jpeg;base64,${readFileSync(`${MOCK_PHOTOS}sesizare_13.jpg`).toString('base64')}`;
const metres = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * 6371000;
};

function reportAnswer(path: string, url: URL, mode: ApiMode, { body }: ApiRequest): Answer | null {
  if (path === '/api/uploads' && mode === 'incarcare') return null;
  if (path === '/api/uploads') return { status: 201, json: { id: 1, preview: PREVIEW, gps: DUP_PIN } };
  if (path === '/api/sesizari/duplicate') {
    const p = { lat: Number(url.searchParams.get('lat')), lon: Number(url.searchParams.get('lon')) };
    const cat = CATEGORIES.find(c => c.id === Number(url.searchParams.get('categorie')))?.name;
    const items: Duplicate[] = DETAILS.filter(d => d.category === cat).map(d => ({ d, m: metres(p, d) })).filter(x => x.m < DUP_METRES)
      .sort((a, b) => a.m - b.m).map(({ d, m }) => ({ id: d.id, title: d.title, status: d.status, subcategory: d.subcategory, street: d.street, distance: Math.round(m),
      lat: d.lat, lon: d.lon }));
    return { status: 200, json: { items } };
  }
  const r = body as unknown as NewReport;
  if (r.title.startsWith('incarcare')) return null;
  if (r.title.startsWith('eroare')) return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (r.title.startsWith('limita')) return refuse(429, 'too_many_requests', 'Poți trimite cel mult 5 sesizări în 10 minute. Încearcă din nou peste câteva minute.');
  const sub = SUBCATEGORIES.find(s => s.id === r.subcategoryId)!, cat = CATEGORIES.find(c => c.id === sub.categoryId)!;
  const json: SesizareDetail = { id: 25, title: r.title, status: 'noua', category: cat.name, subcategory: sub.name, street: r.street, lat: r.lat, lon: r.lon,
    reportedAt: FIXED_NOW.toISOString(), termen: termen('noua', addWorkingDays(TODAY, cat.slaDays), TODAY), votes: 1, description: r.description,
    reper: r.reper ?? null, author: r.anonymous ? null : 'Ana P.', photoWidth: 960, photoHeight: 1280,
    comments: [], viewer: { voted: true, following: true, author: true }, // as the server answers the author (Bucata 10)
    history: [], statusSince: FIXED_NOW.toISOString(), triage: null, mergedInto: null, merges: [] };
  return { status: 201, json };
}

// Bucata 10b: the vote, follow and comments of DS-002. The account of the cetățean and neconfirmat sessions is Ana Popescu, the
// author of #4 in the screenshots (example data, so a state shows "Sesizarea ta", Q-016); the seed's author is Denisa N. A vote
// on #10 and a follow on #10 fail (500), a vote on #12 is over the D-006 limit; a comment follows its text, as DS-003 its title.
const OWN = 4, FAILS = 10, LIMITED = 12;
function detailAnswer(d: SesizareDetail, session: SessionMode): SesizareDetail {
  const own = d.id === OWN;
  const mine = own && (session === 'cetatean' || session === 'neconfirmat');
  return { ...d, ...(own ? { author: 'Ana P.' } : {}),
    viewer: session === 'vizitator' ? null : { voted: mine, following: mine, author: mine }, triage: staffInfo(d, session) };
}

function engagementAnswer(id: number, action: string, { method, body, session }: ApiRequest): Answer {
  const d = DETAILS.find(x => x.id === id);
  if (!d) return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  const error = { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (action === 'vote') {
    if (id === FAILS) return error;
    if (id === LIMITED) return refuse(429, 'too_many_requests', 'Ai votat sau ți-ai retras votul de prea multe ori în ultimele minute. Încearcă din nou peste câteva minute.');
    const on = method === 'PUT';
    return { status: 200, json: { votes: d.votes + (on ? 1 : 0), voted: on } };
  }
  if (action === 'follow') return id === FAILS ? error : { status: 200, json: { following: method === 'PUT' } };
  const text = String(body.text ?? '').trim();
  if (text.startsWith('eroare')) return error;
  if (text.startsWith('limita')) return refuse(429, 'too_many_requests', 'Poți trimite cel mult 10 comentarii în 10 minute. Încearcă din nou peste câteva minute.');
  if (text.startsWith('unita')) return refuse(409, 'merged', 'Sesizarea a fost unită cu alta: votează, comentează și urmărește acolo.');
  const comment: Comment = { id: 1, author: session === 'operator' ? 'Operator' : ANA.name, byOperator: session === 'operator', text, createdAt: FIXED_NOW.toISOString() };
  return { status: 201, json: comment };
}

// Bucata 11b: the triage of DS-004, DS-011 and DS-002. Example statuses and steps (the mocks' seed.js: #14 confirmată, #13 în lucru,
// #20 rezolvată with its photo, #22 respinsă, #18 rezolvată then reopened), on the detail and in the queue only: the map's list stays
// as the seed writes it. The steps are by "Operator" (Q-073). A change to #21 finds it confirmed meanwhile (Q-072); a reason that
// starts with "eroare" fails, with "incarcare" never answers.
const step = (id: number, from: Status, to: Status, day: number, extra: Partial<StatusChange> = {}): StatusChange =>
  ({ id, from, to, reason: null, photo: false, at: at(day, id), ...extra });
const REJECTED = 'Nu am găsit problema la adresa indicată. Dacă o vezi în continuare, trimite o sesizare nouă cu o poză recentă.';
const REOPENED = 'Câinele e din nou liber pe stradă în fiecare dimineață, la aceeași adresă. Revenim la fața locului împreună cu Poliția Locală.';
const EXAMPLES: Record<number, { status: Status; history: StatusChange[] }> = {
  14: { status: 'confirmata', history: [step(1, 'noua', 'confirmata', 17)] },
  13: { status: 'in-lucru', history: [step(1, 'noua', 'confirmata', 17), step(2, 'confirmata', 'in-lucru', 19)] },
  20: { status: 'rezolvata', history: [step(1, 'noua', 'confirmata', 16), step(2, 'confirmata', 'in-lucru', 18), step(3, 'in-lucru', 'rezolvata', 23, { photo: true })] },
  22: { status: 'respinsa', history: [step(1, 'noua', 'respinsa', 17, { reason: REJECTED })] },
  18: { status: 'confirmata', history: [step(1, 'noua', 'confirmata', 16), step(2, 'confirmata', 'in-lucru', 18), step(3, 'in-lucru', 'rezolvata', 21, { photo: true }),
    step(4, 'rezolvata', 'confirmata', 24, { reason: REOPENED })] },
};
const STALE = 21;
const OPEN_STATUSES: string[] = ['noua', 'confirmata', 'in-lucru']; // the queue's default (Q-025)
const FOLLOWERS: Record<number, number> = { 3: 0, 17: 1248 }; // #3: nobody follows (DS-011 "Gol"); otherwise the author and one more
const slaOf = (d: SesizareDetail) => CATEGORIES.find(c => c.name === d.category)!.slaDays;

/** A sesizare with its example status and steps; a reopening starts the termen again from that day (D-015). */
function triaged(d: SesizareDetail): SesizareDetail {
  const ex = EXAMPLES[d.id];
  if (!ex) return d;
  const last = ex.history.at(-1)!;
  const dueOn = last.from === 'rezolvata' || last.from === 'respinsa' ? addWorkingDays(bucharestDay(new Date(last.at)), slaOf(d))
    : addWorkingDays(bucharestDay(new Date(d.reportedAt)), slaOf(d));
  return { ...d, status: ex.status, history: ex.history, statusSince: last.at, termen: termen(ex.status, dueOn, TODAY) };
}
const staffInfo = (d: SesizareDetail, session: SessionMode) =>
  session === 'operator' ? { followers: FOLLOWERS[d.id] ?? 2, slaDays: slaOf(d) } : null;
const notStaff = (session: SessionMode) => session === 'vizitator' ? refuse(401, 'not_signed_in') : session !== 'operator' ? refuse(403, 'not_staff') : null;

// Bucata 14: DS-009. The signed-in Cetățean of the screenshots reported every field sesizare (the seed's one author, D-027) and follows them
// (Q-016), newest first (Q-032); #13 was sent anonymously (Q-018, "Raportată anonim") and the merge #1 → #13 of "unite" shows "Unită cu #13"
// in every state (as the mock's #15 → #14); "lung" takes the long texts of DS-001. Example data for the screenshot only, never seeded.
const ANON_MINE = 13;
function mineAnswer(mode: ApiMode, session: SessionMode): Answer {
  if (session === 'vizitator') return refuse(401, 'not_signed_in');
  if (session === 'neconfirmat') return refuse(403, 'not_confirmed');
  if (session !== 'cetatean') return refuse(403, 'not_citizen');
  const all = (mode === 'lung' ? longItems() : DETAILS).map(d => unite(triaged(d)));
  const list: MyListItem[] = mode === 'gol' || mode === 'nimic' ? [] : all.map(d => ({ ...item(d), mine: true, anonymous: d.id === ANON_MINE, mergedInto: d.mergedInto }));
  const json: MySesizari = { reported: list, following: list };
  return { status: 200, json };
}

// Bucata 12: the merge and unmerge of DS-012. The possible duplicates are computed from the field sesizări as D-005 and D-030 say
// (same category, under 50 m, open, here all reported on 15 Nov); the pairs are #14, #15, #17 (Strada Oslo) and #1, #13. Merging #15
// finds it merged meanwhile with #17 (the mock's conflict), merging #17 fails (500), merging #13 never answers ("Se unește…"), any other merge works. In the "unite" mode #1 is
// merged into #13 (example data: the merge step, the comment "din #1"), for the unmerge and the merged banner.
const open = (d: SesizareDetail) => OPEN_STATUSES.includes(d.status);
const CONFLICT = 15, MERGE_FAILS = 17, MERGE_WAITS = 13, UNITE = { secondary: 1, primary: 13 };
const candidatesOf = (d: SesizareDetail): DuplicateCandidate[] => DETAILS.map(triaged).filter(x => x.id !== d.id && open(x) && x.category === d.category && metres(d, x) < DUP_METRES)
  .sort((a, b) => metres(d, a) - metres(d, b) || a.id - b.id).map(x => ({ id: x.id, title: x.title, status: x.status, street: x.street, distance: Math.round(metres(d, x)) }));
const duplicateMap = (items: SesizareDetail[]): Record<number, number> => Object.fromEntries(items.filter(open)
  .map(d => [d.id, candidatesOf(d)[0]?.id] as const).filter((e): e is [number, number] => e[1] !== undefined));
const sideOf = (d: SesizareDetail): MergeSide => ({ id: d.id, title: d.title, status: d.status, category: d.category, street: d.street, reportedAt: d.reportedAt,
  termen: d.termen, votes: d.votes, comments: d.comments.length, followers: FOLLOWERS[d.id] ?? 2 });
const mergeStep = (): StatusChange => ({ id: 901, from: 'noua', to: 'fuzionata', reason: null, photo: false, at: at(24, 5), merge: UNITE });
const mergedAt = at(24, 5);

/** The "unite" mode: #1 merged into #13 (fuzionată, with its step) and #13 holding it (the step, its photo, its comment "din #1"). */
function unite(d: SesizareDetail): SesizareDetail {
  if (d.id === UNITE.secondary) return { ...d, status: 'fuzionata', termen: null, mergedInto: UNITE.primary, history: [mergeStep()], statusSince: mergedAt };
  if (d.id !== UNITE.primary) return d;
  return { ...d, merges: [{ id: UNITE.secondary, title: DETAILS.find(x => x.id === UNITE.secondary)!.title, at: mergedAt }], history: [...d.history, mergeStep()],
    comments: [...d.comments, { id: 90, author: 'Denisa N.', byOperator: false, text: 'Am văzut și eu groapa asta, e chiar lângă cea raportată.', createdAt: at(23), from: UNITE.secondary }] };
}

function mergeAnswer(path: string, url: URL, mode: ApiMode, { method, body, session }: ApiRequest): Answer | null {
  const no = notStaff(session);
  if (no) return no;
  const m = /^\/api\/sesizari\/(\d+)\/(duplicates|merge-preview|unmerge-preview|merge|unmerge)$/.exec(path)!;
  const all = mode === 'lung' ? DETAILS.map(x => ({ ...x, ...LONG.find(l => l.id === x.id) })) : DETAILS;
  const id = Number(m[1]), d = all.find(x => x.id === id);
  if (!d) return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  const fail = { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  const pick = (x: SesizareDetail) => mode === 'unite' ? unite(triaged(x)) : triaged(x);
  if (m[2] === 'duplicates') return { status: 200, json: { items: candidatesOf(triaged(d)) } };
  if (m[2] === 'merge-preview') {
    const cu = all.find(x => x.id === Number(url.searchParams.get('cu')));
    if (!cu || !candidatesOf(triaged(d)).some(x => x.id === cu.id)) return { status: 400, json: { statusCode: 400, code: 'not_duplicates', message: '' } };
    const a = sideOf(triaged(d)), b = sideOf(triaged(cu));
    // the author of every field sesizare is the same account (Denisa N.): her vote and her follow are on both sides, once
    const effect = (p: MergeSide, s: MergeSide) => ({ votes: 1, commonVotes: 1, comments: p.comments + s.comments, followers: p.followers + s.followers - 1, commonFollowers: 1 });
    const json: MergePreview = { distance: Math.round(metres(d, cu)), a, b, effects: { [a.id]: effect(a, b), [b.id]: effect(b, a) } };
    return { status: 200, json };
  }
  if (m[2] === 'unmerge-preview') {
    if (mode !== 'unite' || id !== UNITE.secondary) return refuse(409, 'not_merged', 'Sesizarea nu mai e unită cu alta.');
    const s = sideOf(triaged(d)), p = sideOf(pick(DETAILS.find(x => x.id === UNITE.primary)!));
    const json: UnmergePreview = { at: mergedAt, secondary: s, primary: p, primaryAfter: { votes: 1, comments: p.comments - 1, followers: p.followers - s.followers + 1 } };
    return { status: 200, json };
  }
  if (method !== 'POST') return null;
  if (m[2] === 'unmerge') return mode === 'unite' && id === UNITE.secondary ? { status: 200, json: detailAnswer(triaged(d), session) } : refuse(409, 'not_merged', 'Sesizarea nu mai e unită cu alta.');
  const into = Number(body.into);
  if (id === MERGE_WAITS) return null;
  if (id === MERGE_FAILS) return fail;
  if (id === CONFLICT) return { status: 409, json: { statusCode: 409, code: 'already_merged', message: 'Sesizarea a fost deja unită cu alta.', mergedInto: MERGE_FAILS } };
  const primary = DETAILS.find(x => x.id === into) ?? d;
  return { status: 200, json: detailAnswer({ ...triaged(primary), merges: [{ id, title: d.title, at: FIXED_NOW.toISOString() }] }, session) };
}

function triageQueue(url: URL, mode: ApiMode, session: SessionMode): Answer {
  const no = notStaff(session);
  if (no) return no;
  const all = (mode === 'lung' ? DETAILS.map(d => ({ ...d, ...LONG.find(l => l.id === d.id) })) : DETAILS).map(triaged);
  const open = mode === 'nimic' ? [] : all.filter(d => OPEN_STATUSES.includes(d.status));
  const late = open.filter(d => d.termen && 'over' in d.termen).length;
  const status = url.searchParams.getAll('status'), cat = CATEGORIES.find(c => c.id === Number(url.searchParams.get('categorie')))?.name;
  const strada = url.searchParams.get('strada');
  const items = mode === 'gol' || mode === 'nimic' ? [] : all.filter(d => (status.length ? status : OPEN_STATUSES).includes(d.status)
    && (!url.searchParams.has('categorie') || d.category === cat) && (!strada || d.street === strada)).map(item).sort(triageOrder);
  const dups = duplicateMap(open);
  const json: TriageQueue = { open: open.length, late, items, ...(Object.keys(dups).length ? { duplicates: dups } : {}) };
  return { status: 200, json };
}

function statusAnswer(id: number, { body, session }: ApiRequest): Answer | null {
  const no = notStaff(session);
  if (no) return no;
  const d = DETAILS.find(x => x.id === id);
  if (!d) return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  const r = body as unknown as StatusChangeRequest, reason = String(r.reason ?? '');
  if (reason.startsWith('incarcare')) return null;
  if (reason.startsWith('eroare')) return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (id === STALE) return { status: 409, json: { statusCode: 409, code: 'stale_status', message: 'Statusul sesizării s-a schimbat între timp.', status: 'confirmata' } };
  const t = triaged(d);
  const history = [...t.history, step(t.history.length + 1, r.from, r.to, 25, { reason: r.reason ?? null, photo: r.to === 'rezolvata' })];
  const json: SesizareDetail = { ...detailAnswer(t, session), status: r.to, history, statusSince: FIXED_NOW.toISOString(),
    termen: r.to === 'rezolvata' || r.to === 'respinsa' ? null : t.termen };
  return { status: 200, json };
}

/** The answer to one /api request, or null for "never answers" (the loading state). */
// DS-005 (Bucata 16): the statuses of the mock's seed.js (example values: #18 and #20 rezolvate on 23 Nov, #10 respinsă), counted by the
// same `statistics` as the server; "gol" and "nimic" have no sesizări, "lung" repeats the 22 fifty-seven times (1,254 sesizări)
const MOCK_STATUS: Record<number, Status> = { 22: 'in-lucru', 20: 'rezolvata', 18: 'rezolvata', 17: 'confirmata', 14: 'confirmata', 13: 'in-lucru', 11: 'confirmata',
  10: 'respinsa', 9: 'in-lucru', 2: 'confirmata', 1: 'confirmata' };
function statisticsAnswer(mode: ApiMode): Answer {
  const rows: StatRow[] = DETAILS.map(d => {
    const status = MOCK_STATUS[d.id] ?? 'noua';
    const sla = CATEGORIES.find(c => c.name === d.category)!.slaDays;
    return { category: d.category, status, reportedAt: d.reportedAt, dueOn: addWorkingDays(bucharestDay(new Date(d.reportedAt)), sla),
      resolvedAt: status === 'rezolvata' ? '2026-11-23T10:00:00.000Z' : null };
  });
  const used = mode === 'gol' || mode === 'nimic' ? [] : mode === 'lung' ? Array.from({ length: 57 }, () => rows).flat() : rows;
  return { status: 200, json: statistics(used, CATEGORIES, TODAY) };
}

// Bucata 15: /api/admin for DS-006 and DS-013. The model is built on the first request of a page and changed by what the state sends
// (resetAdmin() runs before each page load), so the steps of a state reach its result. Example values: an SLA of 99, and the account
// "Mihai P.", fail with a 500; the account "Cristina D." never gets an answer (the "Se salvează" state); the 22 field sesizări are the counts.
type AdminModel = { categories: AdminCategory[]; users: AdminUser[]; nextId: number };
let ADMIN: AdminModel | null = null;
export const resetAdmin = () => { ADMIN = null; };
const LONG_CATEGORY = { name: 'Străzi, trotuare, iluminat public, capace de canalizare și alte probleme ale drumurilor din cartier', count: 1248, open: 1100, sub: 'Groapă' };
const person = (id: number, name: string, email: string, role: AdminUser['role'], over: Partial<AdminUser> = {}): AdminUser =>
  ({ id, name, email, role, confirmed: true, registeredAt: `2026-11-${String(over.id ?? 10).padStart(2, '0')}T08:00:00.000Z`, votes: 0, follows: 0, you: false, ...over });
function adminModel(mode: ApiMode): AdminModel {
  if (ADMIN) return ADMIN;
  const empty = mode === 'gol' || mode === 'nimic';
  const categories = CATEGORIES.map(c => {
    const mine = empty ? [] : DETAILS.filter(d => d.category === c.name);
    return { id: c.id, name: c.name, slaDays: c.slaDays, hidden: false, count: mine.length, open: mine.filter(d => OPEN_STATUSES.includes(MOCK_STATUS[d.id] ?? 'noua')).length,
      subcategories: SUBCATEGORIES.filter(x => x.categoryId === c.id).map(x => ({ id: x.id, name: x.name, hidden: false, count: mine.filter(d => d.subcategory === x.name).length })) };
  });
  if (mode === 'lung') { const c = categories.find(x => x.name === 'Străzi și iluminat')!; c.name = LONG_CATEGORY.name; c.count = LONG_CATEGORY.count; c.open = LONG_CATEGORY.open;
    c.subcategories.find(x => x.name === LONG_CATEGORY.sub)!.count = LONG_CATEGORY.count - 8; }
  const users: AdminUser[] = [
    person(7, 'Andrei C.', 'andrei.c@exemplu.ro', 'cetatean', { confirmed: false, registeredAt: '2026-11-24T08:00:00.000Z' }),
    person(6, mode === 'lung' ? 'Maria-Magdalena Constantinescu-Dumitrescu' : 'Cristina D.',
      mode === 'lung' ? 'maria-magdalena.constantinescu-dumitrescu@asociatia-proprietarilor-tineretului.ro' : 'cristina.d@exemplu.ro', 'cetatean', { votes: 3, follows: 2, registeredAt: '2026-11-21T08:00:00.000Z' }),
    person(5, 'Mihai P.', 'mihai.p@exemplu.ro', 'cetatean', { votes: 1, follows: 1, registeredAt: '2026-11-20T08:00:00.000Z' }),
    person(4, 'Elena V.', 'elena.v@exemplu.ro', 'cetatean', { votes: 5, follows: 4, registeredAt: '2026-11-18T08:00:00.000Z' }),
    person(3, 'Denisa N.', 'cont.seed@exemplu.ro', 'cetatean', { votes: 22, follows: 22, registeredAt: '2026-11-14T08:00:00.000Z' }),
    person(2, 'Radu T.', 'radu.t@exemplu.ro', 'operator', { votes: 2, follows: 2, registeredAt: '2026-11-05T08:00:00.000Z' }),
    person(8, 'Sorin B.', 'sorin.b@exemplu.ro', mode === 'solo' ? 'operator' : 'admin', { registeredAt: '2026-11-03T08:00:00.000Z' }),
    person(1, 'Ioana M.', 'ioana.m@exemplu.ro', 'admin', { you: true, registeredAt: '2026-11-02T08:00:00.000Z' }),
  ];
  return (ADMIN = { categories, users: empty ? users.filter(u => u.you) : users, nextId: 100 });
}
const server500 = { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
const nameRefusal = (message: string, taken: boolean, existing?: string): Answer => taken ? { status: 409, json: { statusCode: 409, code: 'name_taken', message, existing } }
  : { status: 400, json: { statusCode: 400, code: 'invalid_name', message } };
function adminAnswer(path: string, mode: ApiMode, { method, body, session }: ApiRequest): Answer | null {
  if (session === 'vizitator') return refuse(401, 'not_signed_in');
  if (session !== 'admin') return refuse(403, 'not_admin');
  if (mode === 'incarcare') return null;
  if (mode === 'eroare') return server500;
  const m = adminModel(mode);
  const cats = m.categories, sorted = () => cats.sort((a, b) => a.slaDays - b.slaDays || a.id - b.id);
  const cat = (id: string) => cats.find(c => c.id === Number(id));
  const subOf = (id: string) => { for (const c of cats) { const s = c.subcategories.find(x => x.id === Number(id)); if (s) return { c, s }; } return undefined; };
  const notFound: Answer = { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  if (path === '/api/admin/categories') {
    if (method === 'GET') return { status: 200, json: sorted() };
    const slaBad = slaError(body.slaDays);
    if (slaBad) return refuse(400, 'invalid_sla', slaBad);
    const bad = nameError(body.name, cats.map(c => c.name), 'categoriei', takenCategory) || nameError(body.subcategory, [], 'subcategoriei', () => '');
    if (bad) return nameRefusal(bad, bad.startsWith('Există'), cats.find(c => nameKey(c.name) === nameKey(body.name))?.name);
    const c: AdminCategory = { id: m.nextId++, name: tidyName(String(body.name)), slaDays: Number(body.slaDays), hidden: false, count: 0, open: 0,
      subcategories: [{ id: m.nextId++, name: tidyName(String(body.subcategory)), hidden: false, count: 0 }] };
    cats.push(c); sorted();
    return { status: 201, json: c };
  }
  const one = /^\/api\/admin\/categories\/(\d+)$/.exec(path);
  if (one) {
    const c = cat(one[1]!);
    if (!c) return notFound;
    if (method === 'DELETE') {
      if (c.count > 0) return refuse(409, 'has_sesizari', 'Are sesizări, așa că nu se poate șterge.');
      cats.splice(cats.indexOf(c), 1);
      return { status: 204 };
    }
    if ('slaDays' in body) {
      const bad = slaError(body.slaDays);
      if (bad) return refuse(400, 'invalid_sla', bad);
      if (Number(body.slaDays) === 99) return server500;
      c.slaDays = Number(body.slaDays); sorted();
    }
    if ('name' in body) {
      const bad = nameError(body.name, cats.filter(x => x !== c).map(x => x.name), 'categoriei', takenCategory);
      if (bad) return nameRefusal(bad, bad.startsWith('Există'), cats.find(x => x !== c && nameKey(x.name) === nameKey(body.name))?.name);
      c.name = tidyName(String(body.name));
    }
    if ('hidden' in body) c.hidden = body.hidden === true;
    return { status: 200, json: c };
  }
  const addSub = /^\/api\/admin\/categories\/(\d+)\/subcategories$/.exec(path);
  if (addSub) {
    const c = cat(addSub[1]!);
    if (!c) return notFound;
    const bad = nameError(body.name, c.subcategories.map(x => x.name), 'subcategoriei', takenSubcategory(c.name));
    if (bad) return nameRefusal(bad, bad.startsWith('Există'));
    const s = { id: m.nextId++, name: tidyName(String(body.name)), hidden: false, count: 0 };
    c.subcategories.push(s);
    return { status: 201, json: s };
  }
  const sub = /^\/api\/admin\/subcategories\/(\d+)$/.exec(path);
  if (sub) {
    const f = subOf(sub[1]!);
    if (!f) return notFound;
    if (method === 'DELETE') {
      if (f.s.count > 0) return refuse(409, 'has_sesizari', 'Are sesizări, așa că nu se poate șterge.');
      if (f.c.subcategories.length === 1) return refuse(409, 'only_subcategory', 'E singura subcategorie a categoriei.');
      f.c.subcategories.splice(f.c.subcategories.indexOf(f.s), 1);
      return { status: 204 };
    }
    if ('name' in body) {
      const bad = nameError(body.name, f.c.subcategories.filter(x => x !== f.s).map(x => x.name), 'subcategoriei', takenSubcategory(f.c.name));
      if (bad) return nameRefusal(bad, bad.startsWith('Există'));
      f.s.name = tidyName(String(body.name));
    }
    if ('hidden' in body) f.s.hidden = body.hidden === true;
    return { status: 200, json: f.s };
  }
  if (path === '/api/admin/users') return { status: 200, json: [...m.users].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)) };
  const role = /^\/api\/admin\/users\/(\d+)\/role$/.exec(path);
  if (role) {
    const u = m.users.find(x => x.id === Number(role[1]));
    if (!u) return notFound;
    if (u.you) return refuse(403, 'own_role', 'Nu îți poți schimba propriul rol.');
    if (u.name.startsWith('Cristina')) return null; // never answers: "Se salvează"
    if (u.name.startsWith('Mihai')) return server500;
    if (!u.confirmed) return refuse(409, 'account_unconfirmed', 'Contul trebuie să-și confirme întâi emailul.');
    u.role = body.role as AdminUser['role'];
    return { status: 200, json: u };
  }
  return notFound;
}

export function apiAnswer(url: URL, mode: ApiMode, req: ApiRequest = { method: 'GET', body: {}, session: 'vizitator' }): Answer | null {
  const path = url.pathname;
  if (path.startsWith('/api/admin/')) return adminAnswer(path, mode, req);
  if (path === '/api/categories') return { status: 200, json: CATEGORIES };
  if (path === '/api/subcategories') return { status: 200, json: SUBCATEGORIES };
  if (path === '/api/uploads' || path === '/api/sesizari/duplicate' || (path === '/api/sesizari' && req.method === 'POST')) return reportAnswer(path, url, mode, req);
  // The session and the account forms do not follow the mode, so a view can load (or fail) while its header knows who is signed in
  if (path.startsWith('/api/auth/')) return authAnswer(path, req);
  if (path === '/api/unsubscribe' || path.startsWith('/api/unsubscribe/')) return unsubscribeAnswer(path, req);
  const act = /^\/api\/sesizari\/(\d+)\/(vote|follow|comments)$/.exec(path);
  if (act && req.method !== 'GET') return engagementAnswer(Number(act[1]), act[2]!, req);
  if (/^\/api\/sesizari\/\d+\/(duplicates|merge-preview|unmerge-preview|merge|unmerge)$/.test(path) && (req.method === 'POST' || mode !== 'incarcare'))
    return mode === 'eroare' && req.method === 'GET' ? { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } } : mergeAnswer(path, url, mode, req);
  const change = /^\/api\/sesizari\/(\d+)\/status$/.exec(path);
  if (change && req.method === 'POST') return statusAnswer(Number(change[1]), req);
  if (mode === 'incarcare') return null;
  if (mode === 'eroare') return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (path === '/api/me/sesizari') return mineAnswer(mode, req.session);
  if (path === '/api/triage') return triageQueue(url, mode, req.session);
  if (path === '/api/statistics') return statisticsAnswer(mode);
  // the resolution photo of a step: the sesizare's own field photo stands in for it (example)
  const photo = /^\/api\/sesizari\/(\d+)(?:\/status\/\d+)?\/photo\/(thumb|large)$/.exec(path);
  if (photo) {
    const file = `${MOCK_PHOTOS}${photo[2] === 'large' ? 'large/' : ''}sesizare_${photo[1]!.padStart(2, '0')}.jpg`;
    return { file };
  }
  const one = /^\/api\/sesizari\/(\d+)$/.exec(path);
  if (one) {
    const d = (mode === 'lung' ? longItems() : DETAILS).find(x => x.id === Number(one[1])) ?? DETAILS.find(x => x.id === Number(one[1]));
    return d ? { status: 200, json: detailAnswer(mode === 'lung' ? d : mode === 'unite' ? unite(triaged(d)) : triaged(d), req.session) } : { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  }
  if (path === '/api/sesizari') {
    const list: SesizareList = mode === 'gol' ? { total: DETAILS.length, items: [] } : mode === 'nimic' ? { total: 0, items: [] }
      : mode === 'lung' ? { total: 128, items: longItems().map(item) } : { total: DETAILS.length, items: DETAILS.map(item) };
    return { status: 200, json: list };
  }
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
}
