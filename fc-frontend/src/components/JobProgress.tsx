import { useQuery } from '@tanstack/react-query';
import { getJobStatus, isFinished } from '../api/jobs';
import type { JobStatusResponse } from '../api/types';
import ErrorBanner from './ErrorBanner';

/** Polls a batch job every second until it has finished. */
export function useJob(jobId: string | null) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: () => getJobStatus(jobId!),
    enabled: jobId !== null,
    refetchInterval: (query) => (isFinished(query.state.data) ? false : 1000),
  });
}

const LABELS: Record<JobStatusResponse['status'], string> = {
  PENDING: 'Waiting to start…',
  RUNNING: 'Running…',
  COMPLETED: 'Done',
  FAILED: 'Failed',
  STOPPED: 'Stopped',
};

const SKIPS_SHOWN = 20;

/** Status line, counts and (for imports) the rows that were skipped. */
export default function JobProgress({ job, error }: { job: JobStatusResponse | undefined; error: unknown }) {
  if (error) {
    return <ErrorBanner error={error} />;
  }
  if (!job) {
    return <p className="muted">Starting…</p>;
  }
  const badge = job.status === 'COMPLETED' ? 'badge-pass' : job.status === 'FAILED' || job.status === 'STOPPED' ? 'badge-fail' : 'badge-active';
  const skipped = job.skipList ?? [];
  return (
    <div className="job-progress">
      <p>
        <span className={`badge ${badge}`}>{LABELS[job.status]}</span>
      </p>
      {job.type === 'IMPORT' ? (
        <p className="muted">
          Read {job.totalRead}, added {job.totalWrite}, skipped {job.totalSkip}
        </p>
      ) : (
        <p className="muted">Cards written: {job.totalWrite}</p>
      )}
      {job.failureMessage && <div className="error-banner">{job.failureMessage}</div>}
      {skipped.length > 0 && (
        <details>
          <summary>Skipped rows ({job.totalSkip})</summary>
          <ul className="skip-list">
            {skipped.slice(0, SKIPS_SHOWN).map((s) => (
              <li key={s.position}>
                <strong>{job.format === 'JSON' ? 'Item' : 'Row'} {s.position}:</strong> {s.error}
              </li>
            ))}
            {skipped.length > SKIPS_SHOWN && <li className="muted">and {job.totalSkip - SKIPS_SHOWN} more</li>}
          </ul>
        </details>
      )}
    </div>
  );
}
