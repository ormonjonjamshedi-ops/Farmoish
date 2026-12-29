import { Body, Controller, Get, Inject, Put } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { AllowTemporaryPassword, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import type { Db } from '../db/database.js';
import { accounts, files } from '../db/schema.js';
import { langFrom } from '../input.js';
import { DB } from '../tokens.js';

@Controller('me')
export class MeController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  @SignedIn()
  @AllowTemporaryPassword()
  async me(@Session() session: CurrentSession) {
    const [account] = await this.db.select().from(accounts).where(eq(accounts.id, session.accountId));
    const own = { role: account!.role, name: account!.name, phone: account!.phone, lang: account!.lang, mustSetPassword: account!.passwordIsTemporary };
    if (account!.role !== 'shop') return own;
    const attached = await this.db.select().from(files).where(eq(files.accountId, account!.id)).orderBy(asc(files.originalName));
    const view = (f: (typeof attached)[number]) => ({ id: f.id, mime: f.mime, name: f.originalName });
    const photo = attached.find((f) => f.kind === 'photo');
    return {
      ...own, address: account!.address, lat: account!.lat, lng: account!.lng,
      documents: attached.filter((f) => f.kind === 'document').map(view), photo: photo ? view(photo) : null,
    };
  }

  @Put('lang')
  @SignedIn()
  @AllowTemporaryPassword()
  async lang(@Body() body: unknown, @Session() session: CurrentSession) {
    await this.db.update(accounts).set({ lang: langFrom(body) }).where(eq(accounts.id, session.accountId));
    return {};
  }
}
