import { Body, Controller, Inject, Post, Req, Res } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { Public } from '../access/decorators.js';
import { CodesService } from '../codes/codes.service.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field, phoneFrom } from '../input.js';
import { DB } from '../tokens.js';
import { readShopForm } from './multipart.js';
import { RegisterService } from './register.service.js';
import { Tickets } from './tickets.js';

@Controller('register')
export class RegisterController {
  constructor(
    @Inject(CodesService) private readonly codes: CodesService,
    @Inject(Tickets) private readonly tickets: Tickets,
    @Inject(DB) private readonly db: Db,
    @Inject(RegisterService) private readonly register: RegisterService,
  ) {}

  @Post('verify')
  @Public()
  async verify(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const phone = phoneFrom(body);
    await this.codes.check(phone, 'register', field(body, 'code'));
    const [account] = await this.db.select({ status: accounts.status }).from(accounts).where(eq(accounts.phone, phone));
    if (account?.status === 'pending') return { state: 'pending' };
    if (account?.status === 'approved' || account?.status === 'blocked') return { state: 'registered' };
    await this.tickets.issue('register', phone, response);
    return { state: 'form' };
  }

  @Post('firm')
  @Public()
  async firm(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.register.firm(await this.phoneOf(request), body);
    await this.tickets.spend('register', request.headers.cookie, response);
    return {};
  }

  @Post('shop')
  @Public()
  async shop(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    // The ticket is checked before up to 40 MB is read.
    const phone = await this.phoneOf(request);
    await this.register.shop(phone, await readShopForm(request, response));
    await this.tickets.spend('register', request.headers.cookie, response);
    return {};
  }

  private async phoneOf(request: Request) {
    const phone = await this.tickets.phone('register', request.headers.cookie);
    if (!phone) throw new ApiError(400, 'P03');
    return phone;
  }
}
