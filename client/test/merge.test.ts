// Bucata 12: DS-012 without the view: the words of the numbers, the calls of the merge and unmerge endpoints (D-038), and where
// their refusals show (the mock's conflict, a pair that stopped being a duplicate, "Nu am putut"). The route of the dialog.
import { afterEach, expect, test, vi } from 'vitest';
import { comentarii, loadPreview, mergeRefusal, persoane, sendMerge, urmaritori, votesCalc } from '../src/merge.js';
import { mergeParam } from '../src/router.js';

afterEach(() => { vi.unstubAllGlobals(); });

const reply = (status: number, body: unknown) => vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) });

test('the sum before the unique count: "4 + 2 voturi, 1 comun" → 5 persoane afectate (DS-012, D-005)', () => {
  expect(votesCalc(4, 2, 1)).toBe('4 + 2 voturi, 1 comun');
  expect(votesCalc(4, 1, 0)).toBe('4 + 1 vot, niciunul comun');
  expect(votesCalc(4, 1248, 2)).toBe('4 + 1.248 de voturi, 2 comune');
  expect(persoane(5)).toBe('5 persoane afectate');
  expect(persoane(1)).toBe('1 persoană afectată');
  expect(persoane(1251)).toBe('1.251 de persoane afectate');
  expect([comentarii(1), comentarii(3), urmaritori(1), urmaritori(20)]).toEqual(['1 comentariu', '3 comentarii', '1 urmăritor', '20 de urmăritori']);
});

test('the dialog routes: /issues/:id/merge and /issues/:id/unmerge, decoded; no other path', () => {
  expect(mergeParam('/issues/14/merge')).toEqual({ id: '14', kind: 'merge' });
  expect(mergeParam('/issues/1/unmerge/')).toEqual({ id: '1', kind: 'unmerge' });
  expect(mergeParam('/issues/%E0/merge')).toEqual({ id: '', kind: 'merge' });
  expect(mergeParam('/issues/14')).toBeNull();
  expect(mergeParam('/issues/14/status')).toBeNull();
  expect(mergeParam('/issues/14/merge/x')).toBeNull();
});

test('a merge sends the primary to the secondary\'s endpoint; an unmerge sends no body', async () => {
  const fetch = reply(200, { id: 14 });
  vi.stubGlobal('fetch', fetch);
  expect(await sendMerge(15, 14)).toEqual({ ok: true, data: { id: 14 } });
  expect(fetch).toHaveBeenLastCalledWith('/api/sesizari/15/merge', expect.objectContaining({ method: 'POST', body: '{"into":14}' }));
  await sendMerge(15, null);
  expect(fetch.mock.calls.at(-1)![0]).toBe('/api/sesizari/15/unmerge');
  expect(fetch.mock.calls.at(-1)![1]).not.toHaveProperty('body');
  expect(fetch.mock.calls.at(-1)![1].headers).not.toHaveProperty('content-type'); // an empty JSON body is a 400 in Fastify
});

test('a refusal keeps its code and the sesizare it was merged into; no network is status 0', async () => {
  vi.stubGlobal('fetch', reply(409, { code: 'already_merged', mergedInto: 17 }));
  expect(await sendMerge(15, 14)).toEqual({ ok: false, status: 409, code: 'already_merged', mergedInto: 17 });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  expect(await sendMerge(15, 14)).toEqual({ ok: false, status: 0 });
});

test('where a refusal shows: the conflict, the pair that is no duplicate, "Nu am putut" (asked again only for a refusal, not a 500)', () => {
  expect(mergeRefusal({ status: 409, code: 'already_merged', mergedInto: 17 })).toEqual({ show: 'conflict', mergedInto: 17 });
  expect(mergeRefusal({ status: 409, code: 'not_merged' })).toEqual({ show: 'conflict', mergedInto: null });
  expect(mergeRefusal({ status: 400, code: 'not_duplicates' })).toEqual({ show: 'gone' });
  expect(mergeRefusal({ status: 409, code: 'has_merges' })).toEqual({ show: 'gone' });
  expect(mergeRefusal({ status: 500 })).toEqual({ show: 'error', reload: false });
  expect(mergeRefusal({ status: 0 })).toEqual({ show: 'error', reload: false });
  expect(mergeRefusal({ status: 403, code: 'not_staff' })).toEqual({ show: 'error', reload: true });
});

test('a preview: the data; 400 not_duplicates is "none"; 409 is the conflict; 404 is missing; no network is an error', async () => {
  vi.stubGlobal('fetch', reply(200, { distance: 38 }));
  expect(await loadPreview('/x')).toEqual({ kind: 'ok', data: { distance: 38 } });
  vi.stubGlobal('fetch', reply(400, { code: 'not_duplicates' }));
  expect(await loadPreview('/x')).toEqual({ kind: 'none' });
  vi.stubGlobal('fetch', reply(409, { code: 'already_merged', mergedInto: 17 }));
  expect(await loadPreview('/x')).toEqual({ kind: 'conflict', mergedInto: 17 });
  vi.stubGlobal('fetch', reply(404, {}));
  expect(await loadPreview('/x')).toEqual({ kind: 'missing' });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  expect(await loadPreview('/x')).toEqual({ kind: 'error' });
});
