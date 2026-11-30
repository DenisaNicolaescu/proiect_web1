// Bucata 10b: the vote, follow and comments of DS-002 without the view: the checks before sending a comment (D-028, the mock,
// Q-065), the calls of PUT / DELETE / POST, and where a refusal or a failure shows (Q-065, Q-069).
import { afterEach, expect, test, vi } from 'vitest';
import { COMMENT_MSG, NOT_SAVED, commentProblem, engage, refusal } from '../src/engagement.js';

afterEach(() => { vi.unstubAllGlobals(); });

test('a comment is 1–1,000 characters after trimming, as the server counts them (D-028)', () => {
  expect(commentProblem('')).toBe('empty');
  expect(commentProblem('   \n ')).toBe('empty');
  expect(commentProblem('a')).toBeNull();
  expect(commentProblem(`  ${'a'.repeat(1000)}  `)).toBeNull();
  expect(commentProblem('a'.repeat(1001))).toBe('long');
  // characters, not UTF-16 units (D-028): an emoji is one
  expect(commentProblem('👍'.repeat(1000))).toBeNull();
  expect(commentProblem('👍'.repeat(1001))).toBe('long');
});

test('the texts of the mock (Q-065)', () => {
  expect(COMMENT_MSG).toEqual({
    empty: 'Scrie comentariul înainte să-l trimiți.',
    long: 'Comentariul are peste 1.000 de caractere.',
    limit: 'Poți trimite cel mult 10 comentarii în 10 minute. Încearcă din nou peste câteva minute.',
  });
  expect(NOT_SAVED).toEqual({ title: 'Nu am putut salva', text: 'Verifică-ți conexiunea la internet și încearcă din nou.' });
});

test('the D-006 limit shows its own message; no network or a server error shows "Nu am putut salva" (Q-065)', () => {
  expect(refusal({ status: 429, code: 'too_many_requests' })).toEqual({ show: 'limit', reload: false });
  expect(refusal({ status: 0 })).toEqual({ show: 'notSaved', reload: false });
  expect(refusal({ status: 500 })).toEqual({ show: 'notSaved', reload: false });
  expect(refusal({ status: 503 })).toEqual({ show: 'notSaved', reload: false });
});

test('a refusal the mock has no text for shows "Nu am putut salva" and loads the sesizare again (Q-069)', () => {
  for (const [status, code] of [[409, 'merged'], [401, 'not_signed_in'], [403, 'not_confirmed'], [403, 'not_citizen'], [403, 'own_sesizare'],
    [400, 'invalid_text'], [400, 'generic'], [404, undefined]] as const)
    expect(refusal({ status, code })).toEqual({ show: 'notSaved', reload: true });
});

test('PUT and DELETE go without a body; a comment is JSON; the answer or the refusal comes back', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ votes: 2, voted: true }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ statusCode: 429, code: 'too_many_requests', message: '…' }), { status: 429 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 1, author: 'Ana Popescu', text: 'Salut', createdAt: '2026-11-25T10:00:00.000Z' }), { status: 201 }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await engage('/api/sesizari/9/vote', 'PUT')).toEqual({ ok: true, data: { votes: 2, voted: true } });
  expect(fetchMock.mock.calls[0]![1]).toEqual({ method: 'PUT', headers: { accept: 'application/json' } });
  expect(await engage('/api/sesizari/9/vote', 'DELETE')).toEqual({ ok: false, status: 429, code: 'too_many_requests' });
  expect(await engage('/api/sesizari/9/comments', 'POST', { text: 'Salut', website: '' })).toMatchObject({ ok: true, data: { author: 'Ana Popescu' } });
  expect(fetchMock.mock.calls[2]![1]).toEqual({ method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ text: 'Salut', website: '' }) });
});

test('no network is status 0', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  expect(await engage('/api/sesizari/9/follow', 'PUT')).toEqual({ ok: false, status: 0 });
});
