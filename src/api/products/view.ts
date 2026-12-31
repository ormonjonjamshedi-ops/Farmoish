import type { ProductView } from '@farmoish/contracts';
import { desc, eq, or, sql, and } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { products } from '../db/schema.js';

/** `today` is the date in Dushanbe: an ended discount is not sent out at all (plan D4, D5). */
export function toView(row: typeof products.$inferSelect, today: string): ProductView {
  const { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discountPrice, discountUntil, hidden, createdAt } = row;
  const discount = discountPrice !== null && discountUntil !== null && discountUntil >= today ? { price: discountPrice, until: discountUntil } : null;
  return { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount, hidden, createdAt: createdAt.toISOString() };
}

// The usual lower() of this database leaves Tajik capitals as they are (plan D10).
export const lower = (value: unknown) => sql`lower(${value}::text collate "pg_c_utf8")`;

/** A firm's products, newest first. `q` is part of a name or a whole code, taken literally. */
export async function catalogue(db: Db, firmId: string, today: string, q = '') {
  const match = q ? or(sql`strpos(${lower(products.name)}, ${lower(q)}) > 0`, eq(products.code, q)) : undefined;
  const rows = await db.select().from(products).where(and(eq(products.firmId, firmId), match)).orderBy(desc(products.createdAt), desc(products.id));
  return { items: rows.map((row) => toView(row, today)) };
}
