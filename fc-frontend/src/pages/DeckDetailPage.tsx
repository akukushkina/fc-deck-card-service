import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createCard, deleteCard, listCards, updateCard } from '../api/cards';
import { getDeck } from '../api/decks';
import type { CardResponse } from '../api/types';
import CardForm, { type CardFormValues } from '../components/CardForm';
import DeckStats from '../components/DeckStats';
import ErrorBanner from '../components/ErrorBanner';
import ExportDialog from '../components/ExportDialog';
import ImportDialog from '../components/ImportDialog';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import { useStartSession } from '../session/useStartSession';

const PAGE_SIZE = 20;

type Editing = { mode: 'create' } | { mode: 'edit'; card: CardResponse } | null;

export default function DeckDetailPage() {
  const { deckId = '' } = useParams();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Editing>(null);
  const [dialog, setDialog] = useState<'import' | 'export' | null>(null);
  const study = useStartSession();

  const deck = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeck(deckId),
  });

  const cards = useQuery({
    queryKey: ['cards', deckId, page],
    queryFn: () => listCards(deckId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
    enabled: deck.isSuccess, // do not ask for cards of a deck we cannot open (404/403)
  });

  const save = useMutation({
    mutationFn: (values: CardFormValues) => {
      if (editing?.mode === 'edit') {
        const { card } = editing;
        return updateCard(deckId, card.id, {
          front: values.front !== card.front ? values.front : undefined,
          back: values.back !== card.back ? values.back : undefined,
        });
      }
      return createCard(deckId, values);
    },
    onSuccess: () => {
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['cards', deckId] });
      void queryClient.invalidateQueries({ queryKey: ['deck-stats', deckId] });
    },
  });

  const remove = useMutation({
    mutationFn: (cardId: string) => deleteCard(deckId, cardId),
    onSuccess: () => {
      if (cards.data && cards.data.content.length === 1 && page > 0) {
        setPage(page - 1);
      }
      void queryClient.invalidateQueries({ queryKey: ['cards', deckId] });
    },
  });

  const handleDelete = (card: CardResponse) => {
    if (window.confirm('Delete this card? This cannot be undone.')) {
      remove.mutate(card.id);
    }
  };

  const openCreate = () => {
    save.reset();
    setEditing({ mode: 'create' });
  };

  const openEdit = (card: CardResponse) => {
    save.reset();
    setEditing({ mode: 'edit', card });
  };

  if (deck.isPending) {
    return <p className="muted">Loading deck...</p>;
  }

  if (deck.isError) {
    return (
      <>
        <ErrorBanner error={deck.error} />
        <Link to="/">Back to decks</Link>
      </>
    );
  }

  return (
    <>
      <p>
        <Link to="/">&larr; All decks</Link>
      </p>
      <div className="page-header">
        <div>
          <h1>{deck.data.name}</h1>
          {deck.data.description && <p className="muted">{deck.data.description}</p>}
        </div>
        <div className="row-actions">
          <button className="btn btn-primary" onClick={() => study.start(deck.data)} disabled={study.pending}>
            {study.pending ? 'Starting…' : 'Study now'}
          </button>
          <button className="btn" onClick={openCreate}>
            Add card
          </button>
          <button className="btn" onClick={() => setDialog('import')}>
            Import
          </button>
          <button className="btn" onClick={() => setDialog('export')}>
            Export
          </button>
        </div>
      </div>

      {study.nothingDue && <p className="notice">{study.nothingDue.message}</p>}

      <DeckStats deckId={deckId} />

      <ErrorBanner error={cards.error ?? remove.error ?? study.error} />

      {cards.isPending && <p className="muted">Loading cards...</p>}

      {cards.data && cards.data.content.length === 0 && (
        <div className="empty">
          <p>This deck has no cards yet.</p>
          <button className="btn btn-primary" onClick={openCreate}>
            Add the first card
          </button>
        </div>
      )}

      {cards.data && cards.data.content.length > 0 && (
        <>
          <p className="muted">{cards.data.totalElements} cards</p>
          <ul className="list">
            {cards.data.content.map((card) => (
              <CardItem
                key={card.id}
                card={card}
                onEdit={() => openEdit(card)}
                onDelete={() => handleDelete(card)}
                busy={remove.isPending}
              />
            ))}
          </ul>
          <Pagination page={cards.data.page} totalPages={cards.data.totalPages} onChange={setPage} />
        </>
      )}

      {editing && (
        <Modal title={editing.mode === 'create' ? 'New card' : 'Edit card'} onClose={() => setEditing(null)}>
          <CardForm
            initial={editing.mode === 'edit' ? { front: editing.card.front, back: editing.card.back } : undefined}
            submitLabel={editing.mode === 'create' ? 'Add' : 'Save'}
            pending={save.isPending}
            error={save.error}
            onSubmit={(values) => save.mutate(values)}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {dialog === 'import' && <ImportDialog deckId={deckId} onClose={() => setDialog(null)} />}
      {dialog === 'export' && <ExportDialog deckId={deckId} deckName={deck.data.name} onClose={() => setDialog(null)} />}
    </>
  );
}

interface CardItemProps {
  card: CardResponse;
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
}

function CardItem({ card, onEdit, onDelete, busy }: CardItemProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <li className="card-panel card-item">
      <div className="card-text">
        <div className="card-front">{card.front}</div>
        {revealed ? (
          <div className="card-back">{card.back}</div>
        ) : (
          <button className="btn btn-small" onClick={() => setRevealed(true)}>
            Show answer
          </button>
        )}
        <div className="muted small">Next review: {card.nextReviewDate}</div>
      </div>
      <div className="row-actions">
        <button className="btn btn-small" onClick={onEdit}>
          Edit
        </button>
        <button className="btn btn-small btn-danger" onClick={onDelete} disabled={busy}>
          Delete
        </button>
      </div>
    </li>
  );
}
