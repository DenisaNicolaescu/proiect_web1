// What the API answers in the screenshots (npm run screens): the 22 field sesizări of Field.md as the seed writes them
// (nouă, by "Denisa N.", the author's vote, D-027, D-036), today fixed at 25 Nov 2026 as in the mocks. The screenshots need
// neither the server nor the database: screens.ts answers /api/** with page.route (PATTERN-007).
// The "lung" state takes the long texts of docs/design/mocks/DS-001.html: example data, for the screenshot only, never seeded.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DUP_METRES, addWorkingDays, bucharestDay, termen, type Category, type Comment, type Duplicate, type NewReport, type SesizareDetail, type SesizareList,
  type Status, type Subcategory } from '@proiect/shared';
import { FIELD_FILE, parseField } from '../server/src/seed/field.js';

export type ApiMode = 'date' | 'gol' | 'nimic' | 'eroare' | 'incarcare' | 'lung';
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
      history: [], statusSince: r.reportedAt.toISOString(), triage: null }; // nouă without steps, as the seed (Bucata 11)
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
export type SessionMode = 'vizitator' | 'cetatean' | 'neconfirmat' | 'operator';
export type ApiRequest = { method: string; body: Record<string, unknown>; session: SessionMode };
const ANA = { id: 101, name: 'Ana Popescu', email: 'ana.popescu@exemplu.ro', role: 'cetatean', confirmed: true };
const refuse = (status: number, code: string, message = '') => ({ status, json: { statusCode: status, code, message } });

function authAnswer(path: string, { method, body, session }: ApiRequest): Answer | null {
  const email = String(body.email ?? ''), password = String(body.password ?? ''), token = String(body.token ?? '');
  if (email.startsWith('incarcare@') || token.startsWith('incarcare') || path === '/api/auth/reset/incarcare') return null;
  if (email.startsWith('eroare@')) return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (path === '/api/auth/me') return { status: 200, json: { user: session === 'vizitator' ? null
    : session === 'operator' ? { ...ANA, role: 'operator' } : { ...ANA, confirmed: session === 'cetatean' } } };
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
  if (['/api/auth/reset/request', '/api/auth/confirm/resend', '/api/auth/logout'].includes(path)) return { status: 204 };
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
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
    history: [], statusSince: FIXED_NOW.toISOString(), triage: null };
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
    viewer: session === 'vizitator' ? null : { voted: mine, following: mine, author: mine } };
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

/** The answer to one /api request, or null for "never answers" (the loading state). */
export function apiAnswer(url: URL, mode: ApiMode, req: ApiRequest = { method: 'GET', body: {}, session: 'vizitator' }): Answer | null {
  const path = url.pathname;
  if (path === '/api/categories') return { status: 200, json: CATEGORIES };
  if (path === '/api/subcategories') return { status: 200, json: SUBCATEGORIES };
  if (path === '/api/uploads' || path === '/api/sesizari/duplicate' || (path === '/api/sesizari' && req.method === 'POST')) return reportAnswer(path, url, mode, req);
  // The session and the account forms do not follow the mode, so a view can load (or fail) while its header knows who is signed in
  if (path.startsWith('/api/auth/')) return authAnswer(path, req);
  const act = /^\/api\/sesizari\/(\d+)\/(vote|follow|comments)$/.exec(path);
  if (act && req.method !== 'GET') return engagementAnswer(Number(act[1]), act[2]!, req);
  if (mode === 'incarcare') return null;
  if (mode === 'eroare') return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  const photo = /^\/api\/sesizari\/(\d+)\/photo\/(thumb|large)$/.exec(path);
  if (photo) {
    const file = `${MOCK_PHOTOS}${photo[2] === 'large' ? 'large/' : ''}sesizare_${photo[1]!.padStart(2, '0')}.jpg`;
    return { file };
  }
  const one = /^\/api\/sesizari\/(\d+)$/.exec(path);
  if (one) {
    const d = (mode === 'lung' ? longItems() : DETAILS).find(x => x.id === Number(one[1])) ?? DETAILS.find(x => x.id === Number(one[1]));
    return d ? { status: 200, json: detailAnswer(d, req.session) } : { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  }
  if (path === '/api/sesizari') {
    const list: SesizareList = mode === 'gol' ? { total: DETAILS.length, items: [] } : mode === 'nimic' ? { total: 0, items: [] }
      : mode === 'lung' ? { total: 128, items: longItems().map(item) } : { total: DETAILS.length, items: DETAILS.map(item) };
    return { status: 200, json: list };
  }
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
}
