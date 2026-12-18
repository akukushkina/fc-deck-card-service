import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { isFinished, startImport } from '../api/jobs';
import { IMPORT_MAX_BYTES } from '../api/types';
import ErrorBanner from './ErrorBanner';
import JobProgress, { useJob } from './JobProgress';
import Modal from './Modal';

interface ImportDialogProps {
  deckId: string;
  onClose: () => void;
}

/** Uploads a CSV or JSON file of cards into the deck and follows the import job until it is done. */
export default function ImportDialog({ deckId, onClose }: ImportDialogProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = useMutation({ mutationFn: (f: File) => startImport(deckId, f) });
  const jobId = submit.data?.jobId ?? null;
  const job = useJob(jobId);

  // New cards appear in the deck as soon as the job is done.
  const finished = isFinished(job.data);
  useEffect(() => {
    if (finished) {
      void queryClient.invalidateQueries({ queryKey: ['cards', deckId] });
      void queryClient.invalidateQueries({ queryKey: ['deck-stats', deckId] });
    }
  }, [finished, deckId, queryClient]);

  const choose = (chosen: File | null) => {
    setProblem(null);
    setFile(chosen);
    if (chosen && !/\.(csv|json)$/i.test(chosen.name)) {
      setProblem('Choose a .csv or .json file.');
    } else if (chosen && chosen.size > IMPORT_MAX_BYTES) {
      setProblem('The file is larger than 10 MB.');
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (file && !problem) {
      submit.mutate(file);
    }
  };

  return (
    <Modal title="Import cards" onClose={onClose}>
      {!jobId ? (
        <form className="form" onSubmit={handleSubmit}>
          <p className="muted small">
            CSV with the columns <code>front,back</code> (a header row is optional), or JSON: an array of{' '}
            <code>{'{"front": "…", "back": "…"}'}</code>. Up to 10 MB. Invalid rows, and cards whose front is already in the deck, are skipped and listed.
          </p>
          <label>
            File
            <input type="file" accept=".csv,.json" onChange={(e) => choose(e.target.files?.[0] ?? null)} required />
          </label>
          {problem && <div className="notice">{problem}</div>}
          <ErrorBanner error={submit.error} />
          <div className="row-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!file || problem !== null || submit.isPending}>
              {submit.isPending ? 'Uploading…' : 'Import'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {submit.data?.duplicate && (
            <div className="notice">This file was already imported into this deck. Showing that import.</div>
          )}
          <JobProgress job={job.data} error={job.error} />
          <div className="row-actions">
            <button className="btn btn-primary" onClick={onClose}>
              {finished ? 'Close' : 'Close (keeps running)'}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
