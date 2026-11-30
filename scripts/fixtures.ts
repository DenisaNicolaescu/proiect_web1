// What the API answers in the screenshots (npm run screens): the 22 field sesizări of Field.md as the seed writes them
// (nouă, by "Denisa N.", the author's vote, D-027, D-036), today fixed at 25 Nov 2026 as in the mocks. The screenshots need
// neither the server nor the database: screens.ts answers /api/** with page.route (PATTERN-007).
// The "lung" state takes the long texts of docs/design/mocks/DS-001.html: example data, for the screenshot only, never seeded.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { addWorkingDays, bucharestDay, termen, type Category, type SesizareDetail, type SesizareList, type Status } from '@proiect/shared';
import { FIELD_FILE, parseField } from '../server/src/seed/field.js';

export type ApiMode = 'date' | 'gol' | 'eroare' | 'incarcare' | 'lung';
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
      description: r.description, reper: r.reper, author: 'Denisa N.' };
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

export type Answer = { status: number; json: unknown } | { file: string };

/** The answer to one /api request, or null for "never answers" (the loading state). */
export function apiAnswer(url: URL, mode: ApiMode): Answer | null {
  const path = url.pathname;
  if (path === '/api/categories') return { status: 200, json: CATEGORIES };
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
    const list: SesizareList = mode === 'gol' ? { total: DETAILS.length, items: [] }
      : mode === 'lung' ? { total: 128, items: longItems().map(item) } : { total: DETAILS.length, items: DETAILS.map(item) };
    return { status: 200, json: list };
  }
  return { status: 404, json: { statusCode: 404, error: 'Not Found' } };
}
