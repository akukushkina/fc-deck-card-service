import { useQuery } from '@tanstack/react-query';
import { getDeckStats } from '../api/stats';
import { formatDate } from '../format';

/** Progress of one deck, from stats-service. Shown quietly as "not available" if that service cannot answer. */
export default function DeckStats({ deckId }: { deckId: string }) {
  const stats = useQuery({ queryKey: ['deck-stats', deckId], queryFn: () => getDeckStats(deckId) });

  if (stats.isPending) {
    return null;
  }
  if (stats.isError) {
    return <p className="muted small">Deck statistics are not available right now.</p>;
  }

  const s = stats.data;
  return (
    <ul className="stats">
      <li className="card-panel stat">
        <span className="stat-label">Cards</span>
        <span className="stat-value">{s.totalCardCount}</span>
      </li>
      <li className="card-panel stat">
        <span className="stat-label">Due today</span>
        <span className="stat-value">{s.dueCardCount}</span>
      </li>
      <li className="card-panel stat">
        <span className="stat-label" title="Interval of 21 days or more">Mastered</span>
        <span className="stat-value">{s.masteredCardCount}</span>
      </li>
      <li className="card-panel stat">
        <span className="stat-label">Reviews</span>
        <span className="stat-value">{s.totalReviewCount}</span>
      </li>
      <li className="card-panel stat">
        <span className="stat-label">Last studied</span>
        <span className="stat-value stat-value-small">{s.lastSessionDate ? formatDate(s.lastSessionDate) : 'Never'}</span>
      </li>
    </ul>
  );
}
