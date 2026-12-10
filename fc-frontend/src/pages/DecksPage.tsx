import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createDeck, deleteDeck, listDecks, updateDeck } from '../api/decks';
import type { DeckResponse } from '../api/types';
import DeckForm, { type DeckFormValues } from '../components/DeckForm';
import ErrorBanner from '../components/ErrorBanner';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import { useStartSession } from '../session/useStartSession';

const PAGE_SIZE = 12;

type Editing = { mode: 'create' } | { mode: 'edit'; deck: DeckResponse } | null;

export default function DecksPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Editing>(null);
  const study = useStartSession();

  const decks = useQuery({
    queryKey: ['decks', page],
    queryFn: () => listDecks(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const save = useMutation({
    mutationFn: (values: DeckFormValues) => {
      if (editing?.mode === 'edit') {
        const { deck } = editing;
        // PATCH only what changed. The backend ignores empty values, so an unchanged field is omitted.
        return updateDeck(deck.id, {
          name: values.name !== deck.name ? values.name : undefined,
          description: values.description !== (deck.description ?? '') ? values.description : undefined,
        });
      }
      return createDeck({ name: values.name, description: values.description });
    },
    onSuccess: () => {
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const remove = useMutation({
    mutationFn: (deckId: string) => deleteDeck(deckId),
    onSuccess: () => {
      // If the last deck on a later page was removed, step back one page.
      if (decks.data && decks.data.content.length === 1 && page > 0) {
        setPage(page - 1);
      }
      void queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const handleDelete = (deck: DeckResponse) => {
    if (window.confirm(`Delete "${deck.name}" and all of its cards? This cannot be undone.`)) {
      remove.mutate(deck.id);
    }
  };

  const openCreate = () => {
    save.reset();
    setEditing({ mode: 'create' });
  };

  const openEdit = (deck: DeckResponse) => {
    save.reset();
    setEditing({ mode: 'edit', deck });
  };

  return (
    <>
      <div className="page-header">
        <h1>My decks</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          New deck
        </button>
      </div>

      <ErrorBanner error={decks.error ?? remove.error ?? study.error} />

      {decks.isPending && <p className="muted">Loading decks...</p>}

      {decks.data && decks.data.content.length === 0 && (
        <div className="empty">
          <p>You have no decks yet.</p>
          <button className="btn btn-primary" onClick={openCreate}>
            Create your first deck
          </button>
        </div>
      )}

      {decks.data && decks.data.content.length > 0 && (
        <>
          <ul className="grid">
            {decks.data.content.map((deck) => (
              <li key={deck.id} className="card-panel deck-card">
                <Link to={`/decks/${deck.id}`} className="deck-link">
                  <h3>{deck.name}</h3>
                  {deck.description && <p className="muted">{deck.description}</p>}
                </Link>
                {study.nothingDue?.deckId === deck.id && <p className="notice">{study.nothingDue.message}</p>}
                <div className="row-actions">
                  <button className="btn btn-small btn-primary" onClick={() => study.start(deck)} disabled={study.pending}>
                    {study.startingDeckId === deck.id ? 'Starting…' : 'Study'}
                  </button>
                  <button className="btn btn-small" onClick={() => openEdit(deck)}>
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(deck)}
                    disabled={remove.isPending}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={decks.data.page} totalPages={decks.data.totalPages} onChange={setPage} />
        </>
      )}

      {editing && (
        <Modal title={editing.mode === 'create' ? 'New deck' : 'Edit deck'} onClose={() => setEditing(null)}>
          <DeckForm
            initial={
              editing.mode === 'edit'
                ? { name: editing.deck.name, description: editing.deck.description ?? '' }
                : undefined
            }
            submitLabel={editing.mode === 'create' ? 'Create' : 'Save'}
            pending={save.isPending}
            error={save.error}
            onSubmit={(values) => save.mutate(values)}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </>
  );
}
