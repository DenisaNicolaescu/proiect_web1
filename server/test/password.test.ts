// Bucata 5: passwords are stored only as their scrypt hash (D-035); the rule is at least 8 characters (D-016) and, since
// Bucata 8, not one of the very common passwords (D-041 (1)).
import { describe, expect, test } from 'vitest';
import { checkPassword, COMMON_PASSWORDS, hashPassword, PasswordError, verifyPassword } from '../src/accounts/password.js';

describe('scrypt hash (D-035)', () => {
  test('the right password verifies, a wrong one does not', async () => {
    const stored = await hashPassword('parola-exemplu');
    expect(stored).not.toContain('parola-exemplu');
    expect(await verifyPassword('parola-exemplu', stored)).toBe(true);
    expect(await verifyPassword('parola-exemplV', stored)).toBe(false);
  });

  test('the same password gets a different salt, so a different hash, each time', async () => {
    expect(await hashPassword('parola-exemplu')).not.toBe(await hashPassword('parola-exemplu'));
  });

  test('a stored value that is not a scrypt hash never verifies', async () => {
    expect(await verifyPassword('parola-exemplu', 'parola-exemplu')).toBe(false);
  });

  // Review of PR #5: a malformed or tampered hash gives false, never an error or a costly scrypt
  test.each([
    ['N not a number', (h: string[]) => { h[1] = 'abc'; }],
    ['N not a power of two', (h: string[]) => { h[1] = '16000'; }],
    ['N above 2^17', (h: string[]) => { h[1] = String(2 ** 20); }],
    ['N of 1', (h: string[]) => { h[1] = '1'; }],
    ['r above 16', (h: string[]) => { h[2] = '64'; }],
    ['r of 0', (h: string[]) => { h[2] = '0'; }],
    ['p above 4', (h: string[]) => { h[3] = '1000'; }],
    ['p with decimals', (h: string[]) => { h[3] = '1.5'; }],
    ['a missing hash', (h: string[]) => { h.length = 5; }],
  ])('a stored hash with %s gives false', async (_, spoil) => {
    const parts = (await hashPassword('parola-exemplu')).split('$');
    spoil(parts);
    await expect(verifyPassword('parola-exemplu', parts.join('$'))).resolves.toBe(false);
  });
});

describe('the password rule (D-016)', () => {
  test('8 characters are enough, 7 are not; characters, not bytes', () => {
    expect(() => checkPassword('sibiu-26')).not.toThrow(); // was '12345678', now a common password (D-041; owner's OK, 2026-11-30)
    expect(() => checkPassword('1234567')).toThrow(/cel puțin 8 caractere/);
    expect(() => checkPassword('ăîșțâăîș')).not.toThrow();
    expect(() => checkPassword('ăîșțâăî')).toThrow(/cel puțin 8 caractere/);
  });
});

describe('the very common passwords (D-041 (1))', () => {
  test.each(['12345678', 'password', 'PassWord', 'iloveyou', 'QWERTYUIOP'])('%s is refused, whatever its case', (pw) => {
    expect(() => checkPassword(pw)).toThrow(PasswordError);
    expect(() => checkPassword(pw)).toThrow(/foarte des folosită/);
  });

  test('the error says which rule it broke, so the client shows the right message', () => {
    const code = (pw: string) => { try { checkPassword(pw); return null; } catch (e) { return (e as PasswordError).code; } };
    expect(code('1234567')).toBe('password_short');
    expect(code('12345678')).toBe('password_common');
    expect(code('sibiu-26')).toBeNull();
  });

  test('the list holds only entries of at least 8 characters, in lower case', () => {
    expect(COMMON_PASSWORDS.size).toBeGreaterThan(1500);
    for (const pw of COMMON_PASSWORDS) {
      expect([...pw].length).toBeGreaterThanOrEqual(8);
      expect(pw).toBe(pw.toLowerCase());
    }
  });
});
