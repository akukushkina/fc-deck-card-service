import { request } from './client';
import type { DeckStatsResponse, SummaryResponse } from './types';

// stats-service builds its numbers from study events on Kafka, so they can trail a finished review by a moment.
export const getSummary = () => request<SummaryResponse>('/api/v1/stats/summary');

export const getDeckStats = (deckId: string) => request<DeckStatsResponse>(`/api/v1/stats/decks/${deckId}`);
