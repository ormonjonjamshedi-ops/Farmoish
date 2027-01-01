import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { eq } from 'drizzle-orm';
import type { Request } from 'express';
import type { Db } from '../db/database.js';
import { accounts, sessions } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { ACCESS, ALLOW_BLOCKED, ALLOW_TEMPORARY, type Access, type CurrentSession } from './decorators.js';
import { hashToken, readCookie } from './token.js';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    const access = this.reflector.getAllAndOverride<Access | undefined>(ACCESS, targets);
    if (access === 'public') return true;

    const request = context.switchToHttp().getRequest<Request & { session?: CurrentSession }>();
    const bearer = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const token = bearer ?? readCookie(request.headers.cookie, 'sid');
    if (!token) throw new ApiError(401, 'P26', { reason: 'none' });

    const tokenHash = hashToken(token);
    const [row] = await this.db
      .select({ session: sessions, account: accounts })
      .from(sessions)
      .innerJoin(accounts, eq(accounts.id, sessions.accountId))
      .where(eq(sessions.tokenHash, tokenHash));
    if (!row || row.session.revokedAt || row.session.endsAt <= this.clock.now() || (row.account.status !== 'approved' && row.account.status !== 'blocked')) {
      throw new ApiError(401, 'P26', { reason: 'ended' });
    }
    const blocked = row.account.status === 'blocked';
    if (blocked && !this.reflector.getAllAndOverride<boolean>(ALLOW_BLOCKED, targets)) throw new ApiError(403, 'P26', { reason: 'blocked' });
    if ((access === 'admin' || access === 'firm' || access === 'shop') && row.account.role !== access) throw new ApiError(403, 'P26');
    if (row.account.passwordIsTemporary && !this.reflector.getAllAndOverride<boolean>(ALLOW_TEMPORARY, targets)) {
      throw new ApiError(403, 'P26');
    }
    request.session = {
      tokenHash,
      accountId: row.account.id,
      role: row.account.role,
      phone: row.account.phone,
      passwordIsTemporary: row.account.passwordIsTemporary,
      blocked,
    };
    return true;
  }
}
