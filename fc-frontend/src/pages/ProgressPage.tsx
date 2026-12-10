import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getSummary } from '../api/stats';
import type { DailyCountResponse } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import ErrorBanner from '../components/ErrorBanner';
import { formatDate, formatDateTime } from '../format';
import { listStoredSessions } from '../session/sessionStore';

/** Streaks, totals and the last 30 days (stats-service), plus the sessions started in this browser. */
export default function ProgressPage() {
  const { userId } = useAuth();
  const summary = useQuery({ queryKey: ['summary'], queryFn: getSummary });
  const recent = userId ? listStoredSessions(userId) : [];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Progress</h1>
          <p className="muted">Updated a few seconds after each review.</p>
        </div>
        <button className="btn" onClick={() => void summary.refetch()} disabled={summary.isFetching}>
          {summary.isFetching ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <ErrorBanner error={summary.error} />
      {summary.isPending && <p className="muted">Loading…</p>}

      {summary.data && (
        <>
          <ul className="stats">
            <li className="card-panel stat">
              <span className="stat-label">Current streak</span>
              <span className="stat-value">{days(summary.data.currentStreak)}</span>
            </li>
            <li className="card-panel stat">
              <span className="stat-label">Longest streak</span>
              <span className="stat-value">{days(summary.data.longestStreak)}</span>
            </li>
            <li className="card-panel stat">
              <span className="stat-label">Sessions completed</span>
              <span className="stat-value">{summary.data.totalSessionsCompleted}</span>
            </li>
            <li className="card-panel stat">
              <span className="stat-label">Cards reviewed</span>
              <span className="stat-value">{summary.data.totalCardsReviewed}</span>
            </li>
          </ul>

          <section className="section">
            <h2>Reviews in the last 30 days</h2>
            <DailyChart days={summary.data.dailyReviewCounts} />
          </section>
        </>
      )}

      <section className="section">
        <h2>Recent sessions</h2>
        {recent.length === 0 ? (
          <p className="muted">
            No sessions yet. Open a deck on the <Link to="/">Decks</Link> page and press Study.
          </p>
        ) : (
          <ul className="list">
            {recent.map((session) => (
              <li key={session.sessionId} className="card-panel card-item">
                <div className="card-text">
                  <span className="card-front">{session.deckName}</span>
                  <span className="muted small">
                    {formatDateTime(session.startedAt)} · {session.cards.length} cards
                  </span>
                </div>
                <div className="row-actions">
                  <Link className="btn btn-small" to={`/sessions/${session.sessionId}`}>
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function days(n: number) {
  return n === 1 ? '1 day' : `${n} days`;
}

/** One bar per day; the height is the number of reviews that day. */
function DailyChart({ days: data }: { days: DailyCountResponse[] }) {
  const max = Math.max(1, ...data.map((d) => d.reviewCount));
  const total = data.reduce((sum, d) => sum + d.reviewCount, 0);
  if (total === 0) {
    return <p className="muted">No reviews in the last 30 days yet.</p>;
  }
  return (
    <div className="card-panel chart" role="img" aria-label={`${total} reviews in the last 30 days`}>
      <div className="chart-bars">
        {data.map((d) => (
          <div key={d.date} className="chart-col" title={`${formatDate(d.date)}: ${d.reviewCount} reviews, ${d.sessionCount} sessions`}>
            <div className="chart-bar" style={{ height: `${(d.reviewCount / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="chart-axis muted small">
        <span>{formatDate(data[0].date)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
