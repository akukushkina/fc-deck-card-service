import { request } from './client';
import type { CardRequest, CardResponse, CardUpdateRequest, PagedResponse } from './types';

const base = (deckId: string) => `/api/v1/decks/${deckId}/cards`;

export const listCards = (deckId: string, page: number, size: number) =>
  request<PagedResponse<CardResponse>>(base(deckId), { query: { page, size } });

export const createCard = (deckId: string, body: CardRequest) =>
  request<CardResponse>(base(deckId), { method: 'POST', body });

export const updateCard = (deckId: string, cardId: string, body: CardUpdateRequest) =>
  request<CardResponse>(`${base(deckId)}/${cardId}`, { method: 'PATCH', body });

export const deleteCard = (deckId: string, cardId: string) =>
  request<void>(`${base(deckId)}/${cardId}`, { method: 'DELETE' });
