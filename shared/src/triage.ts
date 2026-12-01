// The triage of DS-004 and DS-011 (Bucata 11): the steps of the status workflow (D-015, Q-023), the order of the queue
// (Q-025) and the shapes and refusals of its endpoints (D-038).
import type { SesizareListItem, Status, Termen } from './sesizare.js';

/** D-015: forward one step, respinsă from any open status, a closed one back to confirmată (reopening); fuzionată has none. */
export const NEXT_STATUS: Record<Status, readonly Status[]> = {
  'noua': ['confirmata', 'respinsa'], 'confirmata': ['in-lucru', 'respinsa'], 'in-lucru': ['rezolvata', 'respinsa'],
  'rezolvata': ['confirmata'], 'respinsa': ['confirmata'], 'fuzionata': [],
};
export const isReopening = (from: Status) => from === 'rezolvata' || from === 'respinsa';
/** D-015: a reason to reject and to reopen. */
export const needsReason = (from: Status, to: Status) => to === 'respinsa' || isReopening(from);

/** What the order of the queue reads (Q-025). */
export type TriageOrderItem = { id: number; termen: Termen; votes: number; reportedAt: string };
const rank = (t: Termen): [number, number] => (t === null ? [2, 0] : 'over' in t ? [0, -t.over] : [1, t.left]);
/** Q-025: SLA depășit first (most working days over first), then the fewest working days left; on the same SLA, more people
    affected, then the lower #id. The closed ones (no SLA) last, newest first. */
export function triageOrder(a: TriageOrderItem, b: TriageOrderItem): number {
  const [ga, va] = rank(a.termen), [gb, vb] = rank(b.termen);
  if (ga !== gb) return ga - gb;
  if (ga === 2) return b.reportedAt.localeCompare(a.reportedAt) || b.id - a.id;
  return va - vb || b.votes - a.votes || a.id - b.id;
}

/** GET /api/triage: the rows for the filters; open and late count every open sesizare, whatever the filters (the summary of DS-004). */
export interface TriageQueue { open: number; late: number; items: SesizareListItem[];
  /** id → the closest possible duplicate (D-005, D-030) for the open sesizări in `items` that have one: "Posibil duplicat" (Q-071); absent means none */
  duplicates?: Record<number, number> }
/** A step in the status history of DS-002; by an Operator or Admin, shown as "Operator" (Q-073). photo: it has a resolution photo. */
export interface StatusChange { id: number; from: Status; to: Status; reason: string | null; photo: boolean; at: string;
  /** a merge or unmerge step (Bucata 12), on the history of the secondary and of the primary: the two sesizări of the pair */
  merge?: { secondary: number; primary: number } }
/** What an Operator or Admin also sees on DS-002 and DS-011: the Cetățean followers (D-032) and the SLA of the category (D-004). */
export interface TriageInfo { followers: number; slaDays: number }
/** POST /api/sesizari/:id/status: from is the status the operator saw (Q-072); a 409 stale_status also carries `status`, the one it has now. */
export interface StatusChangeRequest { from: Status; to: Status; reason?: string | null; uploadId?: number | null }

export type TriageErrorCode = 'not_signed_in' | 'not_confirmed' | 'not_staff' | 'step_invalid' | 'stale_status' | 'invalid_reason'
  | 'photo_required' | 'upload_invalid';
