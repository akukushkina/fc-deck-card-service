import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startSession } from '../api/sessions';
import type { DeckResponse } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { saveStoredSession } from './sessionStore';

/**
 * Starts a study session for a deck and opens it. When no card is due, study-service answers without a session;
 * `nothingDue` then holds its message for that deck.
 */
export function useStartSession() {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [nothingDue, setNothingDue] = useState<{ deckId: string; message: string } | null>(null);

  // A mutation, not a query: starting a session creates data, so it must only run on a click.
  const mutation = useMutation({
    mutationFn: (deck: Pick<DeckResponse, 'id' | 'name'>) => startSession(deck.id),
    onSuccess: (response, deck) => {
      if (!response.sessionId) {
        setNothingDue({ deckId: deck.id, message: response.message ?? 'No cards are due in this deck today.' });
        return;
      }
      saveStoredSession(userId!, {
        sessionId: response.sessionId,
        deckId: deck.id,
        deckName: deck.name,
        startedAt: new Date().toISOString(),
        cards: response.dueCards,
      });
      navigate(`/study/${response.sessionId}`);
    },
  });

  return {
    start: (deck: Pick<DeckResponse, 'id' | 'name'>) => {
      setNothingDue(null);
      mutation.mutate(deck);
    },
    startingDeckId: mutation.isPending ? mutation.variables?.id : undefined,
    pending: mutation.isPending,
    nothingDue,
    error: mutation.error,
  };
}
