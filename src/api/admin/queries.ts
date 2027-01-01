import { dushanbeDay } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, ne } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, files, type Status } from '../db/schema.js';
import { catalogue } from '../products/view.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { canResend, smsFailed } from './sms-state.js';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES: Status[] = ['pending', 'approved', 'rejected', 'blocked'];

@Injectable()
export class AdminQueries {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  async list(status: unknown) {
    const wanted = STATUSES.find((s) => s === status);
    if (!wanted) throw new ApiError(400, 'P28', { field: 'status' });
    const rows = await this.db.select().from(accounts)
      .where(and(eq(accounts.status, wanted), ne(accounts.role, 'admin')))
      .orderBy(wanted === 'pending' ? asc(accounts.submittedAt) : desc(accounts.decidedAt));
    return {
      items: rows.map((a) => ({
        id: a.id, role: a.role, name: a.name, phone: a.phone, size: a.size, submittedAt: a.submittedAt, decidedAt: a.decidedAt,
        rejectReason: a.rejectReason, smsFailed: smsFailed(a, this.clock.now()), canResend: canResend(a),
        ...(a.status === 'blocked' && { blockReason: a.blockReason }),
      })),
    };
  }

  /** The catalogue of an approved firm, for looking only (R-044). */
  async products(id: string) {
    const [firm] = UUID.test(id)
      ? await this.db.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.id, id), eq(accounts.role, 'firm'), eq(accounts.status, 'approved')))
      : [];
    if (!firm) throw new ApiError(403, 'P26');
    return catalogue(this.db, firm.id, dushanbeDay(this.clock.now()));
  }

  async details(id: string) {
    const [a] = UUID.test(id)
      ? await this.db.select().from(accounts).where(and(eq(accounts.id, id), ne(accounts.role, 'admin')))
      : [];
    if (!a) throw new ApiError(403, 'P26');
    const attached = await this.db.select().from(files).where(eq(files.accountId, a.id)).orderBy(asc(files.originalName));
    const view = (f: (typeof attached)[number]) => ({ id: f.id, mime: f.mime, name: f.originalName });
    const photo = attached.find((f) => f.kind === 'photo');
    const logo = attached.find((f) => f.kind === 'logo');
    return {
      id: a.id, role: a.role, status: a.status, name: a.name, phone: a.phone, size: a.size, address: a.address, lat: a.lat, lng: a.lng,
      rejectReason: a.rejectReason, submittedAt: a.submittedAt, decidedAt: a.decidedAt,
      ...(a.status === 'blocked' && { blockReason: a.blockReason }),
      documents: attached.filter((f) => f.kind === 'document').map(view),
      photo: photo ? view(photo) : null,
      ...(a.role === 'firm' && { logo: logo ? { id: logo.id } : null }),
      smsFailed: smsFailed(a, this.clock.now()),
      canResend: canResend(a),
    };
  }
}
