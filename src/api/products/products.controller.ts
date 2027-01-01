import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AllowBlocked, Firm, Session, type CurrentSession } from '../access/decorators.js';
import { readPicture } from '../files/upload.js';
import { ProductsService } from './products.service.js';

/** A firm's own products. Every route is for firms only, and looks only at the firm's own rows. */
@Controller('products')
@Firm()
@AllowBlocked()
export class ProductsController {
  constructor(@Inject(ProductsService) private readonly products: ProductsService) {}

  @Get()
  list(@Session() session: CurrentSession, @Query('q') q: unknown) {
    return this.products.list(session.accountId, q);
  }

  @Get('by-code')
  byCode(@Session() session: CurrentSession, @Query('code') code: unknown) {
    return this.products.byCode(session.accountId, code);
  }

  @Get(':id')
  one(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.products.one(session.accountId, id);
  }

  @Post()
  async add(@Session() session: CurrentSession, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.products.add(session.accountId, await readPicture(request, response, 'photo'));
  }

  @Put(':id')
  async change(@Session() session: CurrentSession, @Param('id') id: string, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.products.change(session.accountId, id, await readPicture(request, response, 'photo'));
  }

  @Put(':id/hidden')
  hide(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.products.hide(session.accountId, id, body);
  }

  @Delete(':id')
  remove(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.products.remove(session.accountId, id);
  }
}
