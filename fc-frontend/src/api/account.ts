import { request } from './client';

/** Deletes the signed-in account and all its data (DELETE /api/v1/auth/account). The password is checked first. */
export const deleteAccount = (password: string) =>
  request<void>('/api/v1/auth/account', { method: 'DELETE', body: { password } });
