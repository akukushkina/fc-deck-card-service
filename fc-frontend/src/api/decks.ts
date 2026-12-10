import { request } from './client';
import type { DeckRequest, DeckResponse, DeckUpdateRequest, PagedResponse } from './types';

export const listDecks = (page: number, size: number) =>
  request<PagedResponse<DeckResponse>>('/api/v1/decks', { query: { page, size } });

export const getDeck = (deckId: string) => request<DeckResponse>(`/api/v1/decks/${deckId}`);

export const createDeck = (body: DeckRequest) =>
  request<DeckResponse>('/api/v1/decks', { method: 'POST', body });

export const updateDeck = (deckId: string, body: DeckUpdateRequest) =>
  request<DeckResponse>(`/api/v1/decks/${deckId}`, { method: 'PATCH', body });

export const deleteDeck = (deckId: string) =>
  request<void>(`/api/v1/decks/${deckId}`, { method: 'DELETE' });
