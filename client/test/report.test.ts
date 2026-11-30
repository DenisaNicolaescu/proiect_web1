// Bucata 9b: the DS-003 form without the view: the pin and the street kept in step (D-014), the checks before sending
// (the mock, D-028, Q-060), the body of POST /api/sesizari (D-042) and where a refusal of the server is shown (Q-062).
import { expect, test } from 'vitest';
import { EMPTY_FORM, PHOTO_TOO_LARGE, commitStreet, duplicatePath, hasData, inArea, missingTitle, movePin, photoProblem, refusalPlace, reportBody,
  shownDuplicates, streets, typeStreet, validate, type ReportForm } from '../src/report.js';

const DUP_PIN = { lat: 45.81445, lon: 24.13315 }; // the mock's pin on Strada Oslo, 15 m from #13
const OUT_PIN = { lat: 45.818, lon: 24.129 }; // north-west of the polygon (the mock)

test('the pin inside the area gives the nearest street, "dedusă din pin" (D-014 (6))', () => {
  const f = movePin(EMPTY_FORM, DUP_PIN);
  expect(inArea(DUP_PIN)).toBe(true);
  expect(f.pin).toEqual(DUP_PIN);
  expect(f.street).toBe('Strada Oslo');
  expect(f.streetText).toBe('Strada Oslo');
  expect(f.streetAuto).toBe(true);
});

test('a street chosen by hand stays when the pin is at most 10 m from it; otherwise the nearest replaces it', () => {
  const near = commitStreet(typeStreet(EMPTY_FORM, 'str oslo'));
  expect(movePin(near, DUP_PIN)).toMatchObject({ street: 'Strada Oslo', streetAuto: false, streetByHand: true });
  expect(streets.distance(DUP_PIN, 'Strada Picasso')).toBeGreaterThan(10);
  const far = commitStreet(typeStreet(EMPTY_FORM, 'Strada Picasso'));
  expect(movePin(far, DUP_PIN)).toMatchObject({ street: 'Strada Oslo', streetAuto: true });
});

test('the pin outside the area keeps the street as it was, and the move ends the street highlight', () => {
  const typed = commitStreet(typeStreet(EMPTY_FORM, 'picasso'));
  expect(typed.streetFocus).toBe('Strada Picasso');
  const f = movePin(typed, OUT_PIN);
  expect(inArea(OUT_PIN)).toBe(false);
  expect(f).toMatchObject({ pin: OUT_PIN, street: 'Strada Picasso', streetFocus: '' });
});

test('typing opens the suggestions and checks nothing; leaving the field checks the text (D-014 (3), (5), (7))', () => {
  const typing = typeStreet(movePin(EMPTY_FORM, DUP_PIN), 'str londra');
  expect(typing).toMatchObject({ streetText: 'str londra', street: '', streetErr: '', sugOpen: true });
  expect(commitStreet(typing)).toMatchObject({ street: '', streetErr: 'outside', sugOpen: false });
  expect(commitStreet(typeStreet(EMPTY_FORM, 'Strada Florilor'))).toMatchObject({ street: '', streetErr: 'none' });
  // the official name, chosen by hand, and the map centred on it; the pin does not move
  const ok = commitStreet(typeStreet(movePin(EMPTY_FORM, DUP_PIN), 'botticelli'));
  expect(ok).toMatchObject({ street: 'Strada Boticelli', streetText: 'Strada Boticelli', streetByHand: true, streetAuto: false,
    streetFocus: 'Strada Boticelli', pin: DUP_PIN });
  expect(commitStreet(typeStreet(EMPTY_FORM, '  '))).toMatchObject({ street: '', streetErr: '' });
});

test('an empty form: every field but the reper and "anonim" has its message, in the order of the list at the top', () => {
  const e = validate(EMPTY_FORM);
  expect(Object.keys(e)).toEqual(['photo', 'pin', 'cat', 'sub', 'title', 'desc', 'street']);
  expect(e).toEqual({ photo: 'Adaugă o poză cu problema.', pin: 'Pune pinul pe hartă, în conturul cartierului.', cat: 'Alege categoria.',
    sub: 'Alege subcategoria.', title: 'Scrie un titlu scurt.', desc: 'Descrie problema.', street: 'Scrie strada.' });
  expect(missingTitle(1)).toBe('Mai ai de completat un câmp');
  expect(missingTitle(7)).toBe('Mai ai de completat 7 câmpuri');
});

const FULL: ReportForm = { ...movePin(EMPTY_FORM, DUP_PIN), photo: 'done', upload: { id: 7, preview: 'data:image/jpeg;base64,', gps: null },
  categoryId: 12, subcategoryId: 40, title: '  Groapă pe carosabil  ', description: 'Groapă adâncă pe carosabil.', reper: '' };

test('a title under 5 or a description under 10 characters after trimming (D-028, Q-060)', () => {
  expect(validate(FULL)).toEqual({});
  expect(validate({ ...FULL, title: '  Gro  ' })).toEqual({ title: 'Titlul are cel puțin 5 caractere.' });
  expect(validate({ ...FULL, description: 'Groapă.  ' })).toEqual({ desc: 'Descrierea are cel puțin 10 caractere.' });
});

test('a street typed but not found is an error like an empty one; a text not yet checked is not', () => {
  expect(validate({ ...FULL, street: '', streetText: 'Strada Florilor', streetErr: 'none' })).toEqual({ street: 'Scrie strada.' });
  expect(validate({ ...FULL, street: '', streetText: 'oslo', streetErr: '' })).toEqual({});
});

test('the body of POST /api/sesizari: trimmed texts, no reper as null, the honeypot as typed (D-042, D-006)', () => {
  expect(reportBody({ ...FULL, anonymous: true }, '')).toEqual({ uploadId: 7, lat: DUP_PIN.lat, lon: DUP_PIN.lon, subcategoryId: 40,
    title: 'Groapă pe carosabil', description: 'Groapă adâncă pe carosabil.', street: 'Strada Oslo', reper: null, anonymous: true, website: '' });
  expect(reportBody({ ...FULL, reper: ' în fața nr. 12 ' }, 'x').reper).toBe('în fața nr. 12');
});

test('a photo over 10 MB is refused before it is sent, with the server\'s text (D-028, Q-062)', () => {
  expect(photoProblem(10 * 1024 * 1024)).toBeNull();
  expect(photoProblem(10 * 1024 * 1024 + 1)).toBe(PHOTO_TOO_LARGE);
  expect(PHOTO_TOO_LARGE).toBe('Poza are peste 10 MB.');
});

test('where a refusal shows: the photo\'s under the photo, the limit and the area in their own box, the rest at the top (Q-062)', () => {
  expect((['too_large', 'too_many_pixels', 'unsupported_type', 'unreadable', 'upload_invalid'] as const).map(c => refusalPlace(c))).toEqual(Array(5).fill('photo'));
  expect(refusalPlace('too_many_requests')).toBe('limit');
  expect(refusalPlace('outside_area')).toBe('area');
  expect(refusalPlace('street_invalid')).toBe('street');
  expect(refusalPlace('street_not_at_pin')).toBe('street');
  expect(refusalPlace('generic')).toBe('top');
  expect(refusalPlace(undefined)).toBe('top');
});

test('the form has data once anything is filled in, so leaving asks first', () => {
  expect(hasData(EMPTY_FORM)).toBe(false);
  expect(hasData({ ...EMPTY_FORM, reper: 'x' })).toBe(true);
  expect(hasData({ ...EMPTY_FORM, photo: 'loading' })).toBe(true);
  expect(hasData(movePin(EMPTY_FORM, DUP_PIN))).toBe(true);
});

test('the duplicates are asked only for a pin inside the area and a category (D-030)', () => {
  const f = { ...movePin(EMPTY_FORM, DUP_PIN), categoryId: 3 };
  expect(duplicatePath(f)).toBe(`/api/sesizari/duplicate?lat=${DUP_PIN.lat}&lon=${DUP_PIN.lon}&categorie=3`);
  expect(duplicatePath({ ...f, categoryId: null })).toBeNull();
  expect(duplicatePath({ ...movePin(EMPTY_FORM, OUT_PIN), categoryId: 3 })).toBeNull();
  expect(duplicatePath(EMPTY_FORM)).toBeNull();
});

test('the duplicates of another pin or category are not shown while the new answer is on its way (review of PR #10)', () => {
  const items = [{ id: 13 }] as never[];
  const pathA = '/api/sesizari/duplicate?lat=1&lon=2&categorie=3';
  const pathB = '/api/sesizari/duplicate?lat=1&lon=2&categorie=4';
  const loaded = { status: 'ok' as const, data: { items }, path: pathA };
  expect(shownDuplicates(pathA, loaded)).toBe(items);
  expect(shownDuplicates(pathB, loaded)).toEqual([]);
  expect(shownDuplicates(null, loaded)).toEqual([]);
  expect(shownDuplicates(pathA, { status: 'loading' })).toEqual([]);
});

// D-028 counts characters, not UTF-16 units: an emoji is one character, as on the server and in PostgreSQL's char_length
test('the minimum lengths count real characters: 4 emoji are a short title, 5 are enough', () => {
  const f = { ...EMPTY_FORM, title: '👍'.repeat(4), description: '🚧'.repeat(9) };
  expect(validate(f)).toMatchObject({ title: 'Titlul are cel puțin 5 caractere.', desc: 'Descrierea are cel puțin 10 caractere.' });
  const ok = validate({ ...EMPTY_FORM, title: '👍'.repeat(5), description: '🚧'.repeat(10) });
  expect(ok.title).toBeUndefined();
  expect(ok.desc).toBeUndefined();
});
