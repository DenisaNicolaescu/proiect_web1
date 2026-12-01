// Bucata 14: the small rules of DS-010 on the client: the token of the unsubscribe link and the short messages of the switch.
import { describe, expect, test } from 'vitest';
import { returnTo } from '../src/auth';
import { NOTIFY_OFF, NOTIFY_ON, unsubscribeToken } from '../src/profile';

describe('unsubscribeToken (the link of DS-014: /unsubscribe?t=…)', () => {
  test('reads t', () => expect(unsubscribeToken('?t=abcDEF123_-')).toBe('abcDEF123_-'));
  test('is null without t, with an empty t or with characters a token never has', () => {
    expect(unsubscribeToken('')).toBeNull();
    expect(unsubscribeToken('?t=')).toBeNull();
    expect(unsubscribeToken('?t=a b')).toBeNull();
    expect(unsubscribeToken('?t=' + 'a'.repeat(201))).toBeNull();
  });
});

describe('the messages of the switch (DS-010)', () => {
  test('say that the follows stay when the emails are off', () => {
    expect(NOTIFY_ON).toBe('Am pornit emailurile de notificare.');
    expect(NOTIFY_OFF).toBe('Am oprit emailurile de notificare. Sesizările rămân urmărite.');
  });
});

describe('sign-in from DS-010 comes back to the profile (PATTERN-004)', () => {
  test('?din=DS-010 leads to /me/profile', () => {
    expect(returnTo('?din=DS-010')).toEqual({ href: '/me/profile', label: 'Înapoi la contul meu', query: '?din=DS-010' });
  });
});
