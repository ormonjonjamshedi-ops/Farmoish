import type { FileView } from './server-api';

export const STATUSES = ['pending', 'approved', 'rejected', 'blocked'] as const;
export type Status = (typeof STATUSES)[number];
export const listOf = (status: Status) => (status === 'pending' ? '/admin/requests' : `/admin/requests?status=${status}`);

/** A row of the admin's list. */
export interface RequestRow {
  id: string; role: 'firm' | 'shop'; name: string; phone: string; size: 'small' | 'large' | null;
  submittedAt: string; decidedAt: string | null; rejectReason: string | null; smsFailed: boolean; canResend: boolean;
  /** Only of a blocked account. */
  blockReason?: string;
}
/** One request with everything the shop sent. */
export interface RequestDetails extends RequestRow {
  status: Status; address?: string; lat?: number; lng?: number; documents: FileView[]; photo: FileView | null; logo?: { id: string } | null;
}
