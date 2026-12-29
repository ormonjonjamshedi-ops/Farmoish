import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Response } from 'express';
import { hashToken, newToken, readCookie } from '../access/token.js';
import type { Config } from '../config.js';
import type { Db } from '../db/database.js';
import { tickets, type TicketKind } from '../db/schema.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { CONFIG, DB } from '../tokens.js';

const MINUTE = 60_000;
const LIFETIME: Record<TicketKind, number> = { register: 120 * MINUTE, login: 15 * MINUTE, reset: 15 * MINUTE };
const cookieName = (kind: TicketKind) => `${kind}_ticket`;

/** A short-lived proof that the step before was passed, held by the browser in a cookie. */
@Injectable()
export class Tickets {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async issue(kind: TicketKind, phone: string, response: Response) {
    const token = newToken();
    const expiresAt = new Date(this.clock.now().getTime() + LIFETIME[kind]);
    await this.db.insert(tickets).values({ tokenHash: hashToken(token), kind, phone, expiresAt });
    response.cookie(cookieName(kind), token, this.cookieOptions(LIFETIME[kind]));
  }

  /** The phone the ticket was given to, or null when there is none or it is spent or old. */
  async phone(kind: TicketKind, cookies: string | undefined): Promise<string | null> {
    const token = readCookie(cookies, cookieName(kind));
    if (!token) return null;
    const [row] = await this.db.select().from(tickets).where(this.live(kind, token));
    return row?.phone ?? null;
  }

  async spend(kind: TicketKind, cookies: string | undefined, response: Response) {
    const token = readCookie(cookies, cookieName(kind));
    if (token) await this.db.update(tickets).set({ usedAt: this.clock.now() }).where(this.live(kind, token));
    response.clearCookie(cookieName(kind), this.cookieOptions());
  }

  private live(kind: TicketKind, token: string) {
    return and(eq(tickets.tokenHash, hashToken(token)), eq(tickets.kind, kind), isNull(tickets.usedAt), gt(tickets.expiresAt, this.clock.now()));
  }

  private cookieOptions(maxAge?: number) {
    return { httpOnly: true, sameSite: 'lax' as const, secure: this.config.production, path: '/', maxAge };
  }
}
