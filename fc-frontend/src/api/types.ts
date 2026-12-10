// These mirror the DTOs of the services behind the api-gateway.
// The backend omits null fields, so optional fields may be missing entirely.

// ---- deck-card-service ----------------------------------------------------------------------------------------------

export interface DeckResponse {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CardResponse {
  id: string;
  deckId: string;
  ownerId: string;
  front: string;
  back: string;
  easeFactor: number;
  interval: number;
  nextReviewDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
}

export interface DeckRequest {
  name: string;
  description?: string;
}

export interface DeckUpdateRequest {
  name?: string;
  description?: string;
}

export interface CardRequest {
  front: string;
  back: string;
}

export interface CardUpdateRequest {
  front?: string;
  back?: string;
}

// Limits enforced by the backend. Keep these in sync with the request DTOs.
export const LIMITS = {
  deckName: 100,
  deckDescription: 500,
  cardFront: 1000,
  cardBack: 2000,
} as const;

// ---- study-service --------------------------------------------------------------------------------------------------

export interface DueCard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  easeFactor?: number;
  interval?: number;
  nextReviewDate?: string;
}

/** POST /api/v1/sessions. 201 with sessionId, or 200 with an empty list and a message when nothing is due. */
export interface SessionResponse {
  sessionId?: string;
  dueCards: DueCard[];
  message?: string;
}

export type SessionStatus = 'ACTIVE' | 'COMPLETED';

export interface SessionStateResponse {
  sessionId: string;
  deckId: string;
  status: SessionStatus;
  startedAt: string;
  completedAt?: string;
  totalCards: number;
  avgQualityRating: number;
}

export interface ReviewRequest {
  cardId: string;
  qualityRating: number;
}

export interface ReviewResponse {
  reviewId: string;
  cardId: string;
  qualityRating: number;
  newInterval: number;
  newEaseFactor: number;
  nextReviewDate: string;
  /** Only set on the POST response: COMPLETED after the last card of the session. */
  sessionStatus?: SessionStatus;
}

// SM-2 quality scale. 0 to 2 count as a failure: the card comes back tomorrow.
export const QUALITY_RATINGS = [
  { value: 0, label: 'Blackout', hint: 'No memory at all' },
  { value: 1, label: 'Wrong', hint: 'Wrong, but I recognised the answer' },
  { value: 2, label: 'Almost', hint: 'Wrong, but the answer felt familiar' },
  { value: 3, label: 'Hard', hint: 'Correct with serious effort' },
  { value: 4, label: 'Good', hint: 'Correct after a short pause' },
  { value: 5, label: 'Easy', hint: 'Perfect, instant recall' },
] as const;

export function qualityLabel(value: number): string {
  return QUALITY_RATINGS.find((r) => r.value === value)?.label ?? String(value);
}

// ---- stats-service --------------------------------------------------------------------------------------------------

export interface DeckStatsResponse {
  deckId: string;
  totalCardCount: number;
  dueCardCount: number;
  masteredCardCount: number;
  avgEaseFactor: number;
  totalReviewCount: number;
  lastSessionDate?: string;
}

export interface DailyCountResponse {
  date: string;
  reviewCount: number;
  sessionCount: number;
}

export interface SummaryResponse {
  currentStreak: number;
  longestStreak: number;
  totalSessionsCompleted: number;
  totalCardsReviewed: number;
  /** The last 30 days, oldest first. */
  dailyReviewCounts: DailyCountResponse[];
}

// ---- batch-service --------------------------------------------------------------------------------------------------

export type JobState = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'STOPPED';
export type ExportFormat = 'CSV' | 'JSON';

export interface JobSubmissionResponse {
  jobId: string;
  status: JobState;
  /** True when the same file was already imported into this deck; jobId is then that earlier job. */
  duplicate: boolean;
}

export interface SkippedRecord {
  position: number;
  error: string;
}

export interface JobStatusResponse {
  jobId: string;
  type: 'IMPORT' | 'EXPORT';
  status: JobState;
  deckId?: string;
  format?: ExportFormat;
  totalRead: number;
  totalWrite: number;
  totalSkip: number;
  skipList?: SkippedRecord[];
  failureMessage?: string;
  startedAt?: string;
  endedAt?: string;
}

export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;
