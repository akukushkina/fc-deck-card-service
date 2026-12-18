import { useState, type FormEvent } from 'react';
import { deleteAccount } from '../api/account';
import ErrorBanner from './ErrorBanner';
import Modal from './Modal';

interface DeleteAccountDialogProps {
  username: string;
  onDeleted: () => void;
  onClose: () => void;
}

/** Asks for the password, then deletes the account and all its decks, cards, sessions and statistics. */
export default function DeleteAccountDialog({ username, onDeleted, onClose }: DeleteAccountDialogProps) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const confirmed = confirmation.trim() === username;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (e) {
      setError(e);
      setPending(false);
    }
  };

  return (
    <Modal title="Delete account" onClose={pending ? () => undefined : onClose}>
      <form onSubmit={handleSubmit} className="form">
        <p>
          This permanently deletes your account, decks, cards, study history and statistics. It cannot be undone.
        </p>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            autoFocus
          />
        </label>
        <label>
          Type your username <strong>{username}</strong> to confirm
          <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="off" required />
        </label>
        <ErrorBanner error={error} />
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger" disabled={pending || password === '' || !confirmed}>
            {pending ? 'Deleting...' : 'Delete my account'}
          </button>
        </div>
      </form>
    </Modal>
  );
}