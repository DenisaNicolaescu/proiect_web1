// The merge and unmerge of DS-012 (Bucata 12): the shapes of its endpoints (D-038). A merge keeps every row (D-005): the numbers
// here are what the queries count over the pair, votes once per account (COUNT DISTINCT user_id).
import type { Status, Termen } from './sesizare.js';

/** GET /api/sesizari/:id/duplicates: a sesizare that meets D-005 and D-030 against this one; distance in whole metres. */
export interface DuplicateCandidate { id: number; title: string; status: Status; street: string; distance: number }
/** One side of the pair on DS-012: votes, comments and followers as they count now (a primary's include what is merged into it). */
export interface MergeSide { id: number; title: string; status: Status; category: string; street: string; reportedAt: string; termen: Termen;
  votes: number; comments: number; followers: number }
/** What would be on the primary after the merge: unique people, with how many accounts are on both sides. */
export interface MergeEffect { votes: number; commonVotes: number; comments: number; followers: number; commonFollowers: number }
/** GET /api/sesizari/:id/merge-preview?cu=N: both sides, the distance, and the effect for each choice of primary (key: the primary's id). */
export interface MergePreview { distance: number; a: MergeSide; b: MergeSide; effects: Record<number, MergeEffect> }
/** GET /api/sesizari/:id/unmerge-preview (:id the secondary): `secondary` as it returns (its status from before, its own numbers),
    `primary` as it is now, and what the primary has after. */
export interface UnmergePreview { at: string; secondary: MergeSide; primary: MergeSide; primaryAfter: { votes: number; comments: number; followers: number } }
/** A sesizare merged into this one, on DS-002 (its photo "Din #N", its history, "Anulează unirea"). */
export interface MergedInto { id: number; title: string; at: string }
/** POST /api/sesizari/:id/merge: :id is the secondary, `into` the primary. */
export interface MergeRequest { into: number }

export type MergeErrorCode = 'not_signed_in' | 'not_confirmed' | 'not_staff' | 'not_duplicates' | 'already_merged' | 'not_merged' | 'has_merges';
