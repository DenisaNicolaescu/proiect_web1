// Bucata 5: passwords are stored only as their scrypt hash (D-035); the rule is at least 8 characters (D-016; the list of
// very common passwords is Q-048, for Bucata 8).
import { describe, expect, test } from 'vitest';
import { checkPassword, hashPassword, verifyPassword } from '../src/accounts/password.js';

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
});

describe('the password rule (D-016)', () => {
  test('8 characters are enough, 7 are not; characters, not bytes', () => {
    expect(() => checkPassword('12345678')).not.toThrow();
    expect(() => checkPassword('1234567')).toThrow(/cel puțin 8 caractere/);
    expect(() => checkPassword('ăîșțâăîș')).not.toThrow();
    expect(() => checkPassword('ăîșțâăî')).toThrow(/cel puțin 8 caractere/);
  });
});
