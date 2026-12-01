// DS-010 (Bucata 14): the unsubscribe link of DS-014 (/unsubscribe?t=…) and the short messages of the notification switch.
// The token is what the server made (server/src/notifications), never trusted: only its shape is checked here.

/** The `t` of the link, or null when it is missing, empty or not a token's shape (letters, digits, - and _, at most 200). */
export function unsubscribeToken(search: string): string | null {
  const t = new URLSearchParams(search).get('t') ?? '';
  return /^[A-Za-z0-9_-]{1,200}$/.test(t) ? t : null;
}

export const NOTIFY_ON = 'Am pornit emailurile de notificare.';
export const NOTIFY_OFF = 'Am oprit emailurile de notificare. Sesizările rămân urmărite.';
