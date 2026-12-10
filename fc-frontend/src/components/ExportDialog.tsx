import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { downloadExport, startExport } from '../api/jobs';
import type { ExportFormat } from '../api/types';
import ErrorBanner from './ErrorBanner';
import JobProgress, { useJob } from './JobProgress';
import Modal from './Modal';

interface ExportDialogProps {
  deckId: string;
  deckName: string;
  onClose: () => void;
}

/** Exports the deck's cards as CSV or JSON, waits for the job and offers the file. Files are kept for 24 hours. */
export default function ExportDialog({ deckId, deckName, onClose }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>('CSV');
  const submit = useMutation({ mutationFn: () => startExport(deckId, format) });
  const jobId = submit.data?.jobId ?? null;
  const job = useJob(jobId);

  const save = useMutation({
    mutationFn: async () => {
      const { blob, fileName } = await downloadExport(jobId!);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName ?? `${deckName}.${format.toLowerCase()}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
  });

  return (
    <Modal title="Export cards" onClose={onClose}>
      {!jobId ? (
        <div className="form">
          <fieldset className="choice">
            <legend>Format</legend>
            {(['CSV', 'JSON'] as const).map((f) => (
              <label key={f} className="choice-option">
                <input type="radio" name="format" value={f} checked={format === f} onChange={() => setFormat(f)} />
                {f}
              </label>
            ))}
          </fieldset>
          <ErrorBanner error={submit.error} />
          <div className="row-actions">
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={() => submit.mutate()} disabled={submit.isPending}>
              {submit.isPending ? 'Starting…' : 'Export'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <JobProgress job={job.data} error={job.error} />
          <ErrorBanner error={save.error} />
          <div className="row-actions">
            <button className="btn" onClick={onClose}>
              Close
            </button>
            {job.data?.status === 'COMPLETED' && (
              <button className="btn btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending ? 'Downloading…' : `Download ${format}`}
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
