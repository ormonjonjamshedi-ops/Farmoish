import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, ne } from 'drizzle-orm';
import type { Response } from 'express';
import { hashToken, newToken } from '../access/token.js';
import type { Config } from '../config.js';
import type { Db } from '../db/database.js';
import { sessions, type Role } from '../db/schema.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { CONFIG, DB } from '../tokens.js';

const HOUR = 3600_000;
const lifetime = (role: Role) => (role === 'admin' ? 12 * HOUR : 30 * 24 * HOUR);
// Longer than any session, so an ended one still arrives and opens the login screen (plan D3).
const COOKIE_MS = 90 * 24 * HOUR;

@Injectable()
export class Sessions {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** The end time is fixed from this moment and use does not move it. */
  async open(accountId: string, role: Role, response: Response) {
    const token = newToken();
    const now = this.clock.now();
    await this.db.insert(sessions).values({
      tokenHash: hashToken(token), accountId, createdAt: now, endsAt: new Date(now.getTime() + lifetime(role)),
    });
    response.cookie('sid', token, { ...this.cookie(), maxAge: COOKIE_MS });
  }

  async close(tokenHash: string, response: Response) {
    await this.db.update(sessions).set({ revokedAt: this.clock.now() }).where(eq(sessions.tokenHash, tokenHash));
    response.clearCookie('sid', this.cookie());
  }

  /** Ends the account's sessions on other devices, all of them when none is kept. */
  async revokeAll(accountId: string, keepTokenHash?: string) {
    await this.db.update(sessions).set({ revokedAt: this.clock.now() }).where(and(
      eq(sessions.accountId, accountId), isNull(sessions.revokedAt),
      keepTokenHash ? ne(sessions.tokenHash, keepTokenHash) : undefined,
    ));
  }

  private cookie() {
    return { httpOnly: true, sameSite: 'lax' as const, secure: this.config.production, path: '/' };
  }
}
