import { Controller, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Firm, Session, type CurrentSession } from '../access/decorators.js';
import { readPicture } from '../files/upload.js';
import { ProductsService } from './products.service.js';

/** A firm's own products. Every route is for firms only, and looks only at the firm's own rows. */
@Controller('products')
@Firm()
export class ProductsController {
  constructor(@Inject(ProductsService) private readonly products: ProductsService) {}

  @Post()
  async add(@Session() session: CurrentSession, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.products.add(session.accountId, await readPicture(request, response, 'photo'));
  }
}
