// Bucata 17 (review of PR #8): the in-memory limits have a hard cap on keys, and a flood of fresh keys does not make every
// request sweep the whole map (D-031 (7)).
import { expect, test } from 'vitest';
import { hourlyLimit, signInLimit } from '../src/accounts/limits.js';

test('hourlyLimit keeps at most MAX keys under a flood of fresh keys, and the limit of a key still holds', () => {
  let t = 0;
  const limit = hourlyLimit(() => new Date(t), 2, 60 * 60_000, 50);
  for (let i = 0; i < 500; i++) { t += 1; limit.hit(`ip:${i}`); }
  expect(limit.size()).toBeLessThanOrEqual(50);
  // The newest key is still counted: 2 allowed, the 3rd refused
  expect(limit.hit('ip:499')).toBe(true);
  expect(limit.hit('ip:499')).toBe(false);
});

test('hourlyLimit sweeps expired keys at most once a minute, not on every request', () => {
  let t = 0;
  const limit = hourlyLimit(() => new Date(t), 5, 60 * 60_000, 10_000);
  for (let i = 0; i < 100; i++) limit.hit(`old:${i}`);
  t = 61 * 60_000; // all of them have expired
  limit.hit('new:1'); // the first request after a minute sweeps
  expect(limit.size()).toBe(1);
  for (let i = 0; i < 100; i++) limit.hit(`fresh:${i}`);
  expect(limit.size()).toBe(101);
});

test('signInLimit keeps at most MAX keys, and a blocked key stays blocked while the cap works on the others', () => {
  let t = 0;
  const limit = signInLimit(() => new Date(t), { max: 3, windowMs: 10 * 60_000, waitMs: 10 * 60_000, maxKeys: 50 });
  for (let i = 0; i < 3; i++) limit.fail(['ip:victim']);
  expect(limit.blocked(['ip:victim'])).toBe(true);
  for (let i = 0; i < 500; i++) { t += 1; limit.fail([`ip:${i}`]); }
  expect(limit.size()).toBeLessThanOrEqual(50);
  limit.fail(['ip:last']); limit.fail(['ip:last']); limit.fail(['ip:last']);
  expect(limit.blocked(['ip:last'])).toBe(true);
});
