import { useState, type FormEvent } from 'react';
import { LIMITS } from '../api/types';
import ErrorBanner from './ErrorBanner';

export interface CardFormValues {
  front: string;
  back: string;
}

interface CardFormProps {
  initial?: CardFormValues;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (values: CardFormValues) => void;
  onCancel: () => void;
}

export default function CardForm({ initial, submitLabel, pending, error, onSubmit, onCancel }: CardFormProps) {
  const [front, setFront] = useState(initial?.front ?? '');
  const [back, setBack] = useState(initial?.back ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ front: front.trim(), back: back.trim() });
  };

  const incomplete = front.trim() === '' || back.trim() === '';

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Front
        <textarea
          value={front}
          onChange={(e) => setFront(e.target.value)}
          maxLength={LIMITS.cardFront}
          rows={3}
          required
          autoFocus
        />
        <small>
          {front.length}/{LIMITS.cardFront}
        </small>
      </label>
      <label>
        Back
        <textarea
          value={back}
          onChange={(e) => setBack(e.target.value)}
          maxLength={LIMITS.cardBack}
          rows={5}
          required
        />
        <small>
          {back.length}/{LIMITS.cardBack}
        </small>
      </label>
      <ErrorBanner error={error} />
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={pending}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={pending || incomplete}>
          {pending ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
