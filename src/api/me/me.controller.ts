import { Body, Controller, Get, Inject, Put, Req, Res } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { AllowBlocked, AllowTemporaryPassword, Firm, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import type { Db } from '../db/database.js';
import { accounts, files } from '../db/schema.js';
import { readPicture } from '../files/upload.js';
import { langFrom } from '../input.js';
import { Notices } from '../notices/notices.js';
import { DB } from '../tokens.js';
import { Logos } from './logo.js';
import { paymentFrom } from './payment.js';

@Controller('me')
export class MeController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(Logos) private readonly logos: Logos,
    @Inject(Notices) private readonly notices: Notices,
  ) {}

  /** What every page asks for again and again: the number on the bell, and whether the account is blocked (plan D11). */
  @Get('state')
  @SignedIn()
  @AllowTemporaryPassword()
  @AllowBlocked()
  async state(@Session() session: CurrentSession) {
    const [account] = await this.db.select({ status: accounts.status, blockReason: accounts.blockReason }).from(accounts).where(eq(accounts.id, session.accountId));
    return { unread: await this.notices.unread(session.accountId), blockReason: account!.status === 'blocked' ? account!.blockReason : null };
  }

  @Get()
  @SignedIn()
  @AllowTemporaryPassword()
  @AllowBlocked()
  async me(@Session() session: CurrentSession) {
    const [account] = await this.db.select().from(accounts).where(eq(accounts.id, session.accountId));
    const own = { role: account!.role, name: account!.name, phone: account!.phone, lang: account!.lang, mustSetPassword: account!.passwordIsTemporary,
      ...(account!.status === 'blocked' && { blockReason: account!.blockReason }) };
    if (account!.role === 'firm') return { ...own, logo: await this.logos.of(account!.id),
      payment: { card: account!.cardNumber, app: account!.contactApp, phone: account!.contactPhone } };
    if (account!.role !== 'shop') return own;
    const attached = await this.db.select().from(files).where(eq(files.accountId, account!.id)).orderBy(asc(files.originalName));
    const view = (f: (typeof attached)[number]) => ({ id: f.id, mime: f.mime, name: f.originalName });
    const photo = attached.find((f) => f.kind === 'photo');
    return {
      ...own, address: account!.address, lat: account!.lat, lng: account!.lng,
      documents: attached.filter((f) => f.kind === 'document').map(view), photo: photo ? view(photo) : null,
    };
  }

  @Put('logo')
  @Firm()
  @AllowBlocked()
  async logo(@Session() session: CurrentSession, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.logos.set(session.accountId, await readPicture(request, response, 'logo'));
  }

  @Put('payment')
  @Firm()
  @AllowBlocked()
  async payment(@Body() body: unknown, @Session() session: CurrentSession) {
    await this.db.update(accounts).set(paymentFrom(body)).where(eq(accounts.id, session.accountId));
    return {};
  }

  @Put('lang')
  @SignedIn()
  @AllowTemporaryPassword()
  @AllowBlocked()
  async lang(@Body() body: unknown, @Session() session: CurrentSession) {
    await this.db.update(accounts).set({ lang: langFrom(body) }).where(eq(accounts.id, session.accountId));
    return {};
  }
}
