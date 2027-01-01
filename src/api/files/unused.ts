import { eq } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { files, orderLines } from '../db/schema.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/**
 * Forgets a product's photo unless an order shows it (ADR-0010). Call it after the product has let go of the photo,
 * in the same transaction: a send that was copying it has finished by then. Returns the files to remove.
 */
export async function dropPhoto(tx: Tx, photoId: string): Promise<string[]> {
  const [used] = await tx.select({ id: orderLines.id }).from(orderLines).where(eq(orderLines.photoId, photoId)).limit(1);
  if (used) return [];
  const [photo] = await tx.delete(files).where(eq(files.id, photoId)).returning();
  return photo ? [photo.storedName, photo.smallName!] : [];
}
