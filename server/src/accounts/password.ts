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

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, N, r, p, salt, hash] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  return key.length === expected.length && timingSafeEqual(key, expected);
}
