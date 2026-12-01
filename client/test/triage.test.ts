// Bucata 11b: the triage of DS-004 and DS-011 without the views: the queue's filters in the URL (Q-025), the search in the client
// (Q-074), the checks of the reason before sending (D-015, D-028), the call of POST /api/sesizari/:id/status and where its
// refusals show (Q-072, Q-062, Q-069).
import type { SesizareListItem } from '@proiect/shared';
import { afterEach, expect, test, vi } from 'vitest';
import { OPEN_STATUSES, REASON_MSG, changeRefusal, queueActive, queueApiPath, readQueue, reasonProblem, searchMatches, sendChange, writeQueue }
  from '../src/triage.js';

afterEach(() => { vi.unstubAllGlobals(); });

const item = (id: number, title: string) => ({ id, title } as SesizareListItem);

test('no query is the default queue: the open statuses, every category and street, no search (Q-025)', () => {
  const f = readQueue('');
  expect(f).toEqual({ status: ['noua', 'confirmata', 'in-lucru'], categorie: null, strada: null, q: '' });
  expect(OPEN_STATUSES).toEqual(['noua', 'confirmata', 'in-lucru']);
  expect(writeQueue(f)).toBe('');
  expect(queueApiPath(f)).toBe('/api/triage');
  expect(queueActive(f)).toBe(false);
});

test('the filters round-trip through the URL; the API gets status, category and street, never the search (Q-074)', () => {
  const f = { status: ['respinsa', 'noua'] as const, categorie: 3, strada: 'Strada Oslo', q: 'groapă' };
  const q = writeQueue({ ...f, status: [...f.status] });
  expect(q).toBe('?status=noua&status=respinsa&categorie=3&strada=Strada+Oslo&q=groap%C4%83');
  expect(readQueue(q)).toEqual({ status: ['noua', 'respinsa'], categorie: 3, strada: 'Strada Oslo', q: 'groapă' });
  expect(queueApiPath(readQueue(q))).toBe('/api/triage?status=noua&status=respinsa&categorie=3&strada=Strada+Oslo');
  expect(queueActive(readQueue(q))).toBe(true);
  expect(queueActive(readQueue('?q=14'))).toBe(true);
});

test('every status unchecked is kept in the URL and asks the server nothing', () => {
  const none = { ...readQueue(''), status: [] };
  expect(writeQueue(none)).toBe('?status=');
  expect(readQueue('?status=').status).toEqual([]);
  expect(queueApiPath(none)).toBeNull();
});

test('unknown values in the URL are dropped, never sent to the server (D-038)', () => {
  expect(readQueue('?status=fuzionata&status=noua&status=noua&categorie=abc&strada=Strada+Inexistenta'))
    .toEqual({ status: ['noua'], categorie: null, strada: null, q: '' });
  expect(readQueue('?categorie=0').categorie).toBeNull();
  expect(readQueue('?categorie=99999999999').categorie).toBeNull();
});

test('the search: #14 or 14 finds the id, any other text the title, without diacritics and case (Q-074)', () => {
  const a = item(14, 'Trotuar pietonal fisurat și tasat'), b = item(140, 'Groapă cu pietriș desprins');
  expect(searchMatches(a, '')).toBe(true);
  expect(searchMatches(a, '  ')).toBe(true);
  expect(searchMatches(a, '#14')).toBe(true);
  expect(searchMatches(a, '14')).toBe(true);
  expect(searchMatches(b, '14')).toBe(false); // the id, not a part of it
  expect(searchMatches(b, 'groapa')).toBe(true);
  expect(searchMatches(b, 'PIETRIȘ')).toBe(true);
  expect(searchMatches(a, 'si tasat')).toBe(true);
  expect(searchMatches(a, 'groapa')).toBe(false);
});

test('a reason is 5–500 characters after trimming, as the server counts them (D-028)', () => {
  expect(reasonProblem('')).toBe('empty');
  expect(reasonProblem('   ')).toBe('empty');
  expect(reasonProblem(' Nu ')).toBe('short');
  expect(reasonProblem('abcde')).toBeNull();
  expect(reasonProblem(`  ${'a'.repeat(500)}  `)).toBeNull();
  expect(reasonProblem('a'.repeat(501))).toBe('long');
  expect(reasonProblem('👍'.repeat(500))).toBeNull(); // an emoji is one character
  expect(reasonProblem('👍'.repeat(501))).toBe('long');
});

test('the texts of the mock (DS-011)', () => {
  expect(REASON_MSG.empty(false)).toBe('Scrie motivul respingerii: apare în cronologia sesizării, ca vecinii să știe de ce.');
  expect(REASON_MSG.empty(true)).toBe('Scrie motivul redeschiderii: apare în cronologia sesizării, ca vecinii să știe de ce.');
  expect(REASON_MSG.short).toBe('Motivul are cel puțin 5 caractere.');
  expect(REASON_MSG.long).toBe('Motivul are peste 500 de caractere.');
});

test('where a refused or failed change shows (Q-072, Q-062, Q-069)', () => {
  expect(changeRefusal({ status: 409, code: 'stale_status', current: 'in-lucru' })).toEqual({ show: 'stale', current: 'in-lucru' });
  expect(changeRefusal({ status: 400, code: 'invalid_reason' })).toEqual({ show: 'reason' });
  expect(changeRefusal({ status: 400, code: 'photo_required' })).toEqual({ show: 'photo' });
  expect(changeRefusal({ status: 400, code: 'upload_invalid', message: 'Poza nu mai e disponibilă. Încarc-o din nou.' }))
    .toEqual({ show: 'upload', message: 'Poza nu mai e disponibilă. Încarc-o din nou.' });
  expect(changeRefusal({ status: 0 })).toEqual({ show: 'error', reload: false });
  expect(changeRefusal({ status: 500 })).toEqual({ show: 'error', reload: false });
  // a refusal the mock has no text for (session ended, role changed): the error, and the sesizare and the session asked again
  expect(changeRefusal({ status: 401, code: 'not_signed_in' })).toEqual({ show: 'error', reload: true });
  expect(changeRefusal({ status: 403, code: 'not_staff' })).toEqual({ show: 'error', reload: true });
});

test('sendChange posts JSON with the status the operator saw, and reads a 409 with the status it has now', async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ id: 14, status: 'confirmata' }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ statusCode: 409, code: 'stale_status', status: 'in-lucru' }), { status: 409 }))
    .mockRejectedValueOnce(new TypeError('offline'));
  vi.stubGlobal('fetch', fetchMock);
  expect(await sendChange(14, { from: 'noua', to: 'confirmata' })).toEqual({ ok: true, data: { id: 14, status: 'confirmata' } });
  expect(fetchMock.mock.calls[0]![0]).toBe('/api/sesizari/14/status');
  expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ from: 'noua', to: 'confirmata' }) });
  expect(await sendChange(14, { from: 'noua', to: 'confirmata' })).toEqual({ ok: false, status: 409, code: 'stale_status', current: 'in-lucru' });
  expect(await sendChange(14, { from: 'noua', to: 'confirmata' })).toEqual({ ok: false, status: 0 });
});
