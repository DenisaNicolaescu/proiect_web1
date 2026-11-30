// DS-003 · the report form without the view (Bucata 9b), from docs/design/mocks/DS-003.html: the pin and the Stradă field kept in
// step (D-014), the checks before "Trimite" (the mock, D-028, Q-060), the body of POST /api/sesizari (D-042) and where a refusal
// of the server is shown (Q-062). The streets and the area come from the GeoJSON files, the only source (D-009, D-014 (9)).
import { PHOTO_MAX_BYTES, TEXT_LIMITS, charLength, insideArea, streetIndex, type AreaCollection, type NewReport, type Point,
  type ReportErrorCode, type StreetCollection, type UploadResult } from '@proiect/shared';
import type { Load } from './api';
import cartier from '../../docs/design/cartier.geojson?raw';
import strazi from '../../docs/design/strazi.geojson?raw';

const STRAZI = JSON.parse(strazi) as StreetCollection;
export const streets = streetIndex(STRAZI);
/** The line of a street, for its highlight on the map (D-014 (7)). */
export const streetGeo = (name: string) => STRAZI.features.find(f => f.properties.name === name) as unknown as GeoJSON.Feature | undefined;
const AREA = JSON.parse(cartier) as AreaCollection;
export const inArea = (p: Point) => insideArea(AREA, p);

export interface ReportForm {
  photo: 'none' | 'loading' | 'done';
  upload: UploadResult | null;
  /** "Am găsit locația din poză, o folosești?" is open; gpsUsed: the pin was put where the photo was taken */
  gpsAsk: boolean;
  gpsUsed: boolean;
  pin: Point | null;
  categoryId: number | null;
  subcategoryId: number | null;
  title: string;
  description: string;
  /** street: the checked official name ('' while none); streetText: what the field shows (D-014) */
  street: string;
  streetText: string;
  streetAuto: boolean;
  streetByHand: boolean;
  /** the street centred and highlighted on the map (D-014 (7)) */
  streetFocus: string;
  streetErr: '' | 'outside' | 'none';
  sugOpen: boolean;
  reper: string;
  anonymous: boolean;
}

export const EMPTY_FORM: ReportForm = { photo: 'none', upload: null, gpsAsk: false, gpsUsed: false, pin: null, categoryId: null, subcategoryId: null,
  title: '', description: '', street: '', streetText: '', streetAuto: false, streetByHand: false, streetFocus: '', streetErr: '', sugOpen: false,
  reper: '', anonymous: false };

/** The pin moved (tap, drag, the photo's GPS, the browser's GPS): the street follows it inside the area (D-014 (6)); the highlight ends. */
export function movePin(f: ReportForm, p: Point): ReportForm {
  const next = { ...f, pin: p, streetFocus: '' };
  if (!inArea(p)) return next;
  const r = streets.forPin(p, f.street, f.streetByHand);
  return { ...next, street: r.name, streetText: r.name, streetAuto: r.auto, streetByHand: !r.auto, streetErr: '', sugOpen: false };
}

/** Typing in Stradă: suggestions only; the check and its message wait until the person leaves the field (D-014 (5)). */
export const typeStreet = (f: ReportForm, text: string): ReportForm =>
  ({ ...f, streetText: text, street: '', streetAuto: false, streetErr: '', streetFocus: '', sugOpen: true });

/** The person leaves Stradă (or picks a suggestion): the text becomes the official name, or its message (D-014 (3), (5), (7)). */
export function commitStreet(f: ReportForm): ReportForm {
  const closed = { ...f, sugOpen: false };
  if (f.street && f.streetText === f.street) return closed; // nothing typed since the last check
  const r = streets.resolve(f.streetText);
  const cleared = { ...closed, street: '', streetErr: '' as const, streetFocus: '', streetAuto: false };
  if (r.status === 'ok') return { ...cleared, street: r.name, streetText: r.name, streetByHand: true, streetFocus: r.name };
  if (r.status === 'outside' || r.status === 'none') return { ...cleared, streetErr: r.status };
  return cleared;
}

export const STREET_MSG = { outside: 'Strada nu e în aria Cartierului Tineretului.', none: 'Nu am găsit strada. Verifică numele sau mută pinul pe hartă.' };

export type FieldKey = 'photo' | 'pin' | 'cat' | 'sub' | 'title' | 'desc' | 'street';
/** The names in the list at the top ("Mai ai de completat …"), in the order of the form. */
export const FIELD_NAMES: Record<FieldKey, string> = { photo: 'Poza', pin: 'Locul pe hartă', cat: 'Categoria', sub: 'Subcategoria', title: 'Titlul',
  desc: 'Descrierea', street: 'Strada' };
export const missingTitle = (n: number) => n === 1 ? 'Mai ai de completat un câmp' : `Mai ai de completat ${n} câmpuri`;

/** The message of each field that blocks "Trimite" (the mock; Q-060 for the minimum lengths of D-028, counted after trimming as the server does). */
export function validate(f: ReportForm): Partial<Record<FieldKey, string>> {
  const e: Partial<Record<FieldKey, string>> = {};
  const title = f.title.trim(), desc = f.description.trim();
  if (f.photo !== 'done') e.photo = 'Adaugă o poză cu problema.';
  if (!f.pin) e.pin = 'Pune pinul pe hartă, în conturul cartierului.';
  if (f.categoryId === null) e.cat = 'Alege categoria.';
  if (f.subcategoryId === null) e.sub = 'Alege subcategoria.';
  if (!title) e.title = 'Scrie un titlu scurt.';
  else if (charLength(title) < TEXT_LIMITS.title[0]) e.title = `Titlul are cel puțin ${TEXT_LIMITS.title[0]} caractere.`;
  if (!desc) e.desc = 'Descrie problema.';
  else if (charLength(desc) < TEXT_LIMITS.description[0]) e.desc = `Descrierea are cel puțin ${TEXT_LIMITS.description[0]} caractere.`;
  if (!f.street && (!f.streetText.trim() || f.streetErr)) e.street = 'Scrie strada.'; // typed text not yet checked is not an error
  return e;
}

/** POST /api/sesizari (D-042); `website` is the honeypot (D-006), sent as the person (or a bot) left it. */
export function reportBody(f: ReportForm, website: string): NewReport {
  const reper = f.reper.trim();
  return { uploadId: f.upload!.id, lat: f.pin!.lat, lon: f.pin!.lon, subcategoryId: f.subcategoryId!, title: f.title.trim(),
    description: f.description.trim(), street: f.street, reper: reper || null, anonymous: f.anonymous, website };
}

export const hasData = (f: ReportForm) =>
  f.photo !== 'none' || !!f.pin || f.categoryId !== null || !!f.title || !!f.description || !!f.streetText || !!f.reper;

/** The server's text (Q-062), checked here first so 10 MB is not sent for nothing (D-028). */
export const PHOTO_TOO_LARGE = 'Poza are peste 10 MB.';
export const photoProblem = (bytes: number) => bytes > PHOTO_MAX_BYTES ? PHOTO_TOO_LARGE : null;

/** Where a refused request shows (Q-062): under the photo, the D-006 limit box, the area message, under Stradă, or the box at the top. */
export function refusalPlace(code: ReportErrorCode | undefined): 'photo' | 'limit' | 'area' | 'street' | 'top' {
  switch (code) {
    case 'too_large': case 'too_many_pixels': case 'unsupported_type': case 'unreadable': case 'upload_invalid': return 'photo';
    case 'too_many_requests': return 'limit';
    case 'outside_area': return 'area';
    case 'street_invalid': case 'street_not_at_pin': return 'street';
    default: return 'top';
  }
}

/** GET /api/sesizari/duplicate for the pin and the category (D-030); none while the pin is outside the area or no category is chosen. */
export const duplicatePath = (f: ReportForm) =>
  f.pin && inArea(f.pin) && f.categoryId !== null ? `/api/sesizari/duplicate?lat=${f.pin.lat}&lon=${f.pin.lon}&categorie=${f.categoryId}` : null;

/** Only the duplicates of the current pin and category: an older answer is not shown while the new one is on its way (review of PR #10). */
export const shownDuplicates = <T>(path: string | null, load: Load<{ items: T[] }>): T[] =>
  path !== null && load.status === 'ok' && load.path === path ? load.data.items : [];
