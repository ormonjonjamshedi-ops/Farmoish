import { Controller, Get, Inject, Param, Query, Res, StreamableFile } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';
import { AllowBlocked, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { files } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { orderShows } from '../orders/files.js';
import { shopSees } from '../shop/visible.js';
import { DB } from '../tokens.js';
import { FILES, type FileStore } from './store.js';

@Controller('files')
export class FilesController {
  constructor(@Inject(DB) private readonly db: Db, @Inject(FILES) private readonly store: FileStore) {}

  @Get(':id')
  @SignedIn()
  @AllowBlocked()
  async file(@Param('id') id: string, @Query('size') size: unknown, @Session() session: CurrentSession, @Res({ passthrough: true }) response: Response) {
    const [file] = UUID.test(id) ? await this.db.select().from(files).where(eq(files.id, id)) : [];
    // A file that does not exist and someone else's file are answered alike.
    const own = file && (session.role === 'admin' || file.accountId === session.accountId);
    const shown = async () => (session.role === 'shop' && !session.blocked && (await shopSees(this.db, file!))) || orderShows(this.db, file!, session.role, session.accountId);
    if (!file || (!own && !(await shown()))) throw new ApiError(403, 'P26');
    response.set({ 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' });
    const name = size === 'small' && file.smallName ? file.smallName : file.storedName;
    return new StreamableFile(await this.store.read(name), { type: file.mime, disposition: 'inline' });
  }
}
