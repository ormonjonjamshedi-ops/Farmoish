import { eq } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { files, orderLines, products } from '../db/schema.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/**
 * Forgets a picture that no product and no order shows (ADR-0010). Call it after the one that had it has let go of
 * it, in the same transaction: a send that was copying it has finished by then. Returns the files to remove.
 */
export async function dropPhoto(tx: Tx, photoId: string): Promise<string[]> {
  const [used] = await tx.select({ id: orderLines.id }).from(orderLines).where(eq(orderLines.photoId, photoId)).limit(1);
  const [offered] = await tx.select({ id: products.id }).from(products).where(eq(products.photoId, photoId)).limit(1);
  if (used || offered) return [];
  const [photo] = await tx.delete(files).where(eq(files.id, photoId)).returning();
  return photo ? [photo.storedName, photo.smallName!] : [];
}
