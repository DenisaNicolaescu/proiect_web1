// Reporting on DS-003 (D-033, D-042): what the client sends and gets back, and the codes of a refused request, from which
// the client picks the text of its mock (as the account endpoints do with AuthErrorCode).
import type { Status } from './sesizare.js';

/** D-030: a duplicate is strictly under 50 m and reported in the last 30 × 24 hours; fixed in the server, not in the app (D-005). */
export const DUP_METRES = 50;
export const DUP_HOURS = 30 * 24;

/** D-028, counted in characters after trimming. */
export const TEXT_LIMITS = { title: [5, 100], description: [10, 1000], reper: [0, 100], comment: [1, 1000], reason: [5, 500] } as const;
/** D-042 (7): the street is one of the 16 official names, at most 100 characters. */
export const STREET_MAX = 100;

export type ReportErrorCode =
  | 'not_signed_in' | 'not_confirmed' | 'not_citizen' | 'too_many_requests' | 'generic'
  | 'too_large' | 'too_many_pixels' | 'unsupported_type' | 'unreadable'
  | 'invalid_text' | 'subcategory_invalid' | 'outside_area' | 'street_invalid' | 'street_not_at_pin' | 'upload_invalid';

/** The `code` of a refused vote, follow or comment on DS-002 (Bucata 10): the client picks the mock's text from it. */
export type EngagementErrorCode = 'not_signed_in' | 'not_confirmed' | 'not_citizen' | 'own_sesizare' | 'merged' | 'too_many_requests'
  | 'invalid_text' | 'generic';

/** POST /api/uploads: the preview is the thumbnail as a data URL (D-042 (5)); gps only suggests a location (D-033). */
export interface UploadResult { id: number; preview: string; gps: { lat: number; lon: number } | null }

/** POST /api/sesizari: the answer is the new sesizare's detail (SesizareDetail). */
export interface NewReport {
  uploadId: number; lat: number; lon: number; subcategoryId: number; title: string; description: string; street: string;
  reper?: string | null; anonymous?: boolean; website?: string;
}

/** One card of "Există deja, votează-o" (GET /api/sesizari/duplicate): distance in whole metres; lat and lon for its pin on the map. */
export interface Duplicate { id: number; title: string; status: Status; subcategory: string; street: string; distance: number; lat: number; lon: number }

export interface Subcategory { id: number; categoryId: number; name: string }
