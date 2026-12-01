// The page titles of DS-001 and DS-002 (review of PR #6) and the id of /issues/:id, decoded without throwing.
import { expect, test } from 'vitest';
import { issueParam, statusParam } from '../src/router.js';
import { MAP_TITLE, TRIAGE_TITLE, detailTitle, sentTitle, statusTitle } from '../src/views/useTitle.js';

test('the map keeps the neighbourhood in its title', () => {
  expect(MAP_TITLE).toBe('Harta sesizărilor · Cartierul Tineretului');
});

test('the detail title carries the sesizare\'s own title once it is loaded', () => {
  expect(detailTitle('9')).toBe('Sesizarea #9 · Harta sesizărilor');
  expect(detailTitle('9', 'Groapă în asfalt')).toBe('Groapă în asfalt · Sesizarea #9 · Harta sesizărilor');
});

test('after sending, the tab says which sesizare was sent (review of PR #10)', () => {
  expect(sentTitle(25)).toBe('Sesizarea #25 a fost trimisă · Harta sesizărilor');
});

test('the id of /issues/:id is decoded; a malformed escape is not a sesizare, not a crash (Q-052)', () => {
  expect(issueParam('/')).toBeNull();
  expect(issueParam('/issues/9')).toBe('9');
  expect(issueParam('/issues/9/')).toBe('9');
  expect(issueParam('/issues/%39')).toBe('9');
  expect(issueParam('/issues/%E0')).toBe('');
  expect(issueParam('/issues/9/extra')).toBeNull();
});

// Bucata 11b: DS-004 and DS-011 (Q-073: DS-011 is /issues/:id/status)
test('the queue and the status dialog have their own titles', () => {
  expect(TRIAGE_TITLE).toBe('Coada de triaj · Harta sesizărilor');
  expect(statusTitle('14')).toBe('Schimbă statusul · Sesizarea #14 · Harta sesizărilor');
});

test('the id of /issues/:id/status is decoded as the detail\'s', () => {
  expect(statusParam('/issues/14/status')).toBe('14');
  expect(statusParam('/issues/14/status/')).toBe('14');
  expect(statusParam('/issues/%E0/status')).toBe('');
  expect(statusParam('/issues/14')).toBeNull();
  expect(issueParam('/issues/14/status')).toBeNull();
});
