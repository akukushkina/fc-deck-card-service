import { download, request } from './client';
import type { ExportFormat, JobStatusResponse, JobSubmissionResponse } from './types';

const BASE = '/api/v1/jobs';

/** CSV (front,back) or JSON (array of {front, back}); the file extension decides the format. */
export function startImport(deckId: string, file: File) {
  const form = new FormData();
  form.append('deckId', deckId);
  form.append('file', file);
  return request<JobSubmissionResponse>(`${BASE}/import`, { method: 'POST', body: form });
}

export const startExport = (deckId: string, format: ExportFormat) =>
  request<JobSubmissionResponse>(`${BASE}/export`, { method: 'POST', body: { deckId, format } });

export const getJobStatus = (jobId: string) => request<JobStatusResponse>(`${BASE}/${jobId}/status`);

export const downloadExport = (jobId: string) => download(`${BASE}/${jobId}/download`);

export const isFinished = (job: JobStatusResponse | undefined) =>
  job !== undefined && (job.status === 'COMPLETED' || job.status === 'FAILED' || job.status === 'STOPPED');
