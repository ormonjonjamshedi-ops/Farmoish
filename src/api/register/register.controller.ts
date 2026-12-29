import { Body, Controller, Inject, Post, Res } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';
import { Public } from '../access/decorators.js';
import { CodesService } from '../codes/codes.service.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { field, phoneFrom } from '../input.js';
import { DB } from '../tokens.js';
import { Tickets } from './tickets.js';

@Controller('register')
export class RegisterController {
  constructor(
    @Inject(CodesService) private readonly codes: CodesService,
    @Inject(Tickets) private readonly tickets: Tickets,
    @Inject(DB) private readonly db: Db,
  ) {}

  @Post('verify')
  @Public()
  async verify(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const phone = phoneFrom(body);
    await this.codes.check(phone, 'register', field(body, 'code'));
    const [account] = await this.db.select({ status: accounts.status }).from(accounts).where(eq(accounts.phone, phone));
    if (account?.status === 'pending') return { state: 'pending' };
    if (account?.status === 'approved') return { state: 'registered' };
    await this.tickets.issue('register', phone, response);
    return { state: 'form' };
  }
}
