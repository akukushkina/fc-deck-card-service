import { useState, type FormEvent } from 'react';
import { LIMITS } from '../api/types';
import ErrorBanner from './ErrorBanner';

export interface DeckFormValues {
  name: string;
  description: string;
}

interface DeckFormProps {
  initial?: DeckFormValues;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (values: DeckFormValues) => void;
  onCancel: () => void;
}

export default function DeckForm({ initial, submitLabel, pending, error, onSubmit, onCancel }: DeckFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ name: name.trim(), description: description.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={LIMITS.deckName}
          required
          autoFocus
        />
      </label>
      <label>
        Description (optional)
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={LIMITS.deckDescription}
          rows={3}
        />
        <small>
          {description.length}/{LIMITS.deckDescription}
        </small>
      </label>
      <ErrorBanner error={error} />
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={pending}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={pending || name.trim() === ''}>
          {pending ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
