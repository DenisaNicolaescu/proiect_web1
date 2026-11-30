// D-035: a password is stored only as its scrypt hash (node:crypto), with a random salt per password.
// Stored as "scrypt$N$r$p$<salt>$<hash>" (base64), so the cost can change later without breaking the stored ones.
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const COST = { N: 16384, r: 8, p: 1 };
const KEY_LENGTH = 64;
// D-016: at least 8 characters; the list of very common passwords is Q-048 (Bucata 8)
export const PASSWORD_MIN_LENGTH = 8;

const derive = (password: string, salt: Buffer, cost: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFC'), salt, KEY_LENGTH, cost, (err, key) => (err ? reject(err) : resolve(key))));

/** Throws a message for the person when the password breaks the rule of D-016. Counts characters, not bytes. */
export function checkPassword(password: string): void {
  if ([...password].length < PASSWORD_MIN_LENGTH)
    throw new Error(`Parola trebuie să aibă cel puțin ${PASSWORD_MIN_LENGTH} caractere.`);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
}

// Review of PR #5: the cost read from a stored hash must be one this code could have written, so a malformed or tampered
// hash cannot make scrypt throw or run for long: N a power of two from 2 to 2^17, r from 1 to 16, p from 1 to 4
const inRange = (v: number, max: number) => Number.isInteger(v) && v >= 1 && v <= max;
const validCost = (N: number, r: number, p: number) => inRange(N, 2 ** 17) && N > 1 && (N & (N - 1)) === 0 && inRange(r, 16) && inRange(p, 4);

/** True only for the right password; any malformed stored value gives false, never an error. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, N, r, p, salt, hash] = stored.split('$').map((v, i) => (i >= 1 && i <= 3 ? Number(v) : v)) as
    [string, number, number, number, string?, string?];
  if (kind !== 'scrypt' || !salt || !hash || !validCost(N, r, p)) return false;
  try {
    const expected = Buffer.from(hash, 'base64');
    const key = await derive(password, Buffer.from(salt, 'base64'), { N, r, p });
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}
