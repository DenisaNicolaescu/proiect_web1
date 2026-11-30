// What the API answers in the screenshots (npm run screens): the 22 field sesizări of Field.md as the seed writes them
// (nouă, by "Denisa N.", the author's vote, D-027, D-036), today fixed at 25 Nov 2026 as in the mocks. The screenshots need
// neither the server nor the database: screens.ts answers /api/** with page.route (PATTERN-007).
// The "lung" state takes the long texts of docs/design/mocks/DS-001.html: example data, for the screenshot only, never seeded.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { addWorkingDays, bucharestDay, termen, type Category, type SesizareDetail, type SesizareList, type Status } from '@proiect/shared';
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

const DETAILS: SesizareDetail[] = parseField(readFileSync(FIELD_FILE, 'utf8'))
  .sort((a, b) => b.reportedAt.getTime() - a.reportedAt.getTime() || b.id - a.id)
  .map(r => {
    const sla = CATEGORIES.find(c => c.name === r.category)!.slaDays;
    const status: Status = 'noua';
    return { id: r.id, title: r.title, status, category: r.category, subcategory: r.subcategory, street: r.street, lat: r.lat, lon: r.lon,
      reportedAt: r.reportedAt.toISOString(), termen: termen(status, addWorkingDays(bucharestDay(r.reportedAt), sla), TODAY), votes: 1,
      description: r.description, reper: r.reper, author: 'Denisa N.', photoWidth: 960, photoHeight: 1280 }; // the committed photos are 960 × 1280
  });

const LONG: Partial<SesizareDetail>[] = [
  { id: 17, title: 'Cablu electric întins peste trotuar între proprietate și un autoturism parcat, fără protecție, cu pericol de împiedicare și electrocutare', status: 'confirmata', termen: { left: 22 }, votes: 1248 },
  { id: 9, street: 'Intersecția Strada Orhideelor cu Strada Lisabona', status: 'in-lucru', termen: { over: 48 }, votes: 36 },
  { id: 16, title: 'Groapa cu nisip din locul de joacă neîngrijită, cu deșeuri și buruieni și vegetație crescută', termen: { left: 7 }, votes: 214 },
  { id: 12, category: 'Trafic auto, semne de circulație și parcări', subcategory: 'Semn de circulație lipsă sau deteriorat', votes: 0, termen: { over: 12 } },
  { id: 20, title: 'Autoutilitară parcată pe trotuar în intersecție, făcând asigurarea șoferilor aproape imposibilă', status: 'respinsa', termen: null },
];
const longItems = () => LONG.map(l => ({ ...DETAILS.find(d => d.id === l.id)!, ...l }));
const item = ({ description: _d, reper: _r, author: _a, ...rest }: SesizareDetail) => rest;

export type Answer = { status: number; json?: unknown } | { file: string };

// Bucata 8: /api/auth. The session of a state (screens.config.ts `session`), and answers that follow what the state types,
// so the steps of a state reach it without a server: these emails, passwords and tokens are example values of the mocks.
export type SessionMode = 'vizitator' | 'cetatean' | 'neconfirmat';
export type ApiRequest = { method: string; body: Record<string, unknown>; session: SessionMode };
const ANA = { id: 101, name: 'Ana Popescu', email: 'ana.popescu@exemplu.ro', role: 'cetatean', confirmed: true };
const refuse = (status: number, code: string, message = '') => ({ status, json: { statusCode: status, code, message } });

function authAnswer(path: string, { method, body, session }: ApiRequest): Answer | null {
  const email = String(body.email ?? ''), password = String(body.password ?? ''), token = String(body.token ?? '');
  if (email.startsWith('incarcare@') || token.startsWith('incarcare') || path === '/api/auth/reset/incarcare') return null;
  if (email.startsWith('eroare@')) return { status: 500, json: { statusCode: 500, error: 'Internal Server Error' } };
  if (path === '/api/auth/me') return { status: 200, json: { user: session === 'vizitator' ? null : { ...ANA, confirmed: session === 'cetatean' } } };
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

/** The answer to one /api request, or null for "never answers" (the loading state). */
export function apiAnswer(url: URL, mode: ApiMode, req: ApiRequest = { method: 'GET', body: {}, session: 'vizitator' }): Answer | null {
  const path = url.pathname;
  if (path === '/api/categories') return { status: 200, json: CATEGORIES };
  // The session and the account forms do not follow the mode, so a view can load (or fail) while its header knows who is signed in
  if (path.startsWith('/api/auth/')) return authAnswer(path, req);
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
    return d ? { status: 200, json: d } : { status: 404, json: { statusCode: 404, error: 'Not Found' } };
  }
  if (path === '/api/sesizari') {
    const list: SesizareList = mode === 'gol' ? { total: DETAILS.length, items: [] } : mode === 'nimic' ? { total: 0, items: [] }
      : mode === 'lung' ? { total: 128, items: longItems().map(item) } : { total: DETAILS.length, items: DETAILS.map(item) };
    return { status: 200, json: list };
  }
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
}
