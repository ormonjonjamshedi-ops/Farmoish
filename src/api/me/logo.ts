import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { files } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { makePictures } from '../files/pictures.js';
import { FILES, removeUnused, type FileStore } from '../files/store.js';
import type { PictureUpload } from '../files/upload.js';
import { DB } from '../tokens.js';

/** A firm's one logo (R-048). A new one takes the place of the old; a refusal or a fault leaves the old one. */
@Injectable()
export class Logos {
  constructor(@Inject(DB) private readonly db: Db, @Inject(FILES) private readonly store: FileStore) {}

  async of(accountId: string): Promise<{ id: string } | null> {
    const [logo] = await this.db.select({ id: files.id }).from(files).where(and(eq(files.accountId, accountId), eq(files.kind, 'logo')));
    return logo ?? null;
  }

  async set(accountId: string, { file }: PictureUpload) {
    if (!file) throw new ApiError(400, 'P10', { field: 'logo' });
    const { large, small } = await makePictures(file, 'logo');
    const saved: string[] = [];
    let kept: { id: string; replaced: string[] };
    try {
      for (const content of [large, small]) saved.push(await this.store.put(content));
      kept = await this.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`logo:${accountId}`}, 0))`);
        const [old] = await tx.delete(files).where(and(eq(files.accountId, accountId), eq(files.kind, 'logo'))).returning();
        const [logo] = await tx.insert(files).values({
          accountId, kind: 'logo', mime: 'image/webp', bytes: large.length, storedName: saved[0]!, smallName: saved[1]!, originalName: 'logo.webp',
        }).returning({ id: files.id });
        return { id: logo!.id, replaced: old ? [old.storedName, old.smallName!] : [] };
      });
    } catch (error) {
      await removeUnused(this.store, saved);
      throw error;
    }
    // Only now: from here on the new pictures are the logo, whatever happens to the old ones.
    await removeUnused(this.store, kept.replaced);
    return { id: kept.id };
  }
}
