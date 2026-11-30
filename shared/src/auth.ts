// The account rules client and server check alike: the name (D-028) and the password minimum (D-016); the list of very
// common passwords stays on the server (D-041 (1)). And the answers of /api/auth (Bucata 8).
export const NAME_MIN = 2;
export const NAME_MAX = 50;
export const PASSWORD_MIN_LENGTH = 8;

export type Role = 'cetatean' | 'operator' | 'admin';
/** The signed-in account, as GET /api/auth/me and the sign-in answers give it. */
export interface SessionUser { id: number; name: string; email: string; role: Role; confirmed: boolean }

/** The `code` of a refused /api/auth request: the client picks its message from it (the texts of DS-007 / DS-008). */
export type AuthErrorCode = 'generic' | 'name' | 'email' | 'email_used' | 'password_short' | 'password_common'
  | 'wrong_credentials' | 'too_many_attempts' | 'too_many_requests' | 'too_soon' | 'link_expired' | 'not_signed_in' | 'already_confirmed';

/** Characters, not bytes or UTF-16 units, after trimming (D-028). */
export const charLength = (s: string) => [...s].length;
/** At most `max` characters (D-028), never cutting an emoji in two: a text field's limit, which HTML's maxlength would count in UTF-16 units. */
export const clipChars = (s: string, max: number) => (s.length <= max ? s : [...s].slice(0, max).join(''));
export const nameValid = (name: string) => { const n = charLength(name.trim()); return n >= NAME_MIN && n <= NAME_MAX; };
/** The labels a comment shows for staff and for an anonymous author (Q-063, Q-064): no account takes them as its name (D-043 (b)). */
const RESERVED_NAMES = ['operator', 'cetateananonim'];
const nameKey = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s/g, '').toLowerCase();
/** "Operator" or "Cetățean anonim", whatever the case, diacritics (comma or cedilla) and spaces (D-043 (b)). */
export const nameReserved = (name: string) => RESERVED_NAMES.includes(nameKey(name));
export const NAME_RESERVED = 'Numele acesta e rezervat. Alege alt nume.';
/** The first word of the name, for "Bine ai revenit, <prenume>!" (plan assumption 5). */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';
