import { dushanbeDay, isUnit, parseQuantity, unitPrice, type Basket, type BasketLine, type BasketSummary, type ShopFirm } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, getTableColumns, lt, sql } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, basketAdds, basketLines, files, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { paymentsOf } from '../orders/payments.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { knownFirm, toShopProduct, visibleProduct } from './visible.js';

const text = (body: unknown, name: string) => String(field(body, name) ?? '');
/** A price or a number of pieces the screen showed. It is only remembered, never counted with. */
const seen = (body: unknown, name: string) => {
  const value = field(body, name);
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100_000_000 ? value : null;
};

function quantityFrom(body: unknown) {
  const quantity = parseQuantity(text(body, 'quantity'));
  if (quantity === null) throw new ApiError(400, 'P44', { field: 'quantity' });
  return quantity;
}

/** The baskets of a shop (003, ADR-0008). Every method looks only at the lines of the shop that asks. */
@Injectable()
export class Baskets {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  private today() {
    return dushanbeDay(this.clock.now());
  }

  /** The shop's lines with today's price of each, oldest first; `firmId` narrows to one basket. */
  private async lines(shopId: string, firmId?: string): Promise<{ firm: ShopFirm; line: BasketLine }[]> {
    const rows = await this.db
      .select({ line: basketLines, product: getTableColumns(products), firmName: accounts.name, firmStatus: accounts.status, logoId: files.id })
      .from(basketLines)
      .innerJoin(accounts, and(eq(accounts.id, basketLines.firmId), knownFirm))
      .leftJoin(files, and(eq(files.accountId, accounts.id), eq(files.kind, 'logo')))
      // A hidden product, and one of a blocked firm, is joined as if it were not there: nothing of it can get out.
      .leftJoin(products, and(eq(products.id, basketLines.productId), visibleProduct))
      .where(and(eq(basketLines.shopId, shopId), firmId ? eq(basketLines.firmId, firmId) : undefined))
      .orderBy(sql`${accounts.name} collate "und-x-icu"`, accounts.id, asc(basketLines.createdAt), asc(basketLines.id));
    const today = this.today();
    const renamed: Promise<unknown>[] = [];
    const result = rows.map(({ line, product: row, firmName, firmStatus, logoId }) => {
      const { id, unit, quantity, seenPrice, seenPieces } = line;
      const product = row && toShopProduct(row, today);
      const price = product ? unitPrice(product, unit) : null;
      const view: BasketLine = { id, unit, quantity, name: product?.name ?? line.name, product: null };
      if (product && price !== null) {
        view.product = { id: product.id, photoId: product.photoId, price, sum: price * quantity, piecesPerBox: unit === 'box' ? product.piecesPerBox : null };
        if (seenPrice !== price) view.oldPrice = seenPrice;
        if (unit === 'box' && seenPieces !== null && seenPieces !== product.piecesPerBox) view.oldPieces = seenPieces;
      }
      // What the shop sees now is the name it will know the product by, should it go (plan D9).
      if (product && product.name !== line.name) renamed.push(this.db.update(basketLines).set({ name: product.name }).where(eq(basketLines.id, id)));
      // A blocked firm's logo does not open for a shop.
      return { firm: { id: line.firmId, name: firmName, logoId: firmStatus === 'blocked' ? null : logoId }, line: view };
    });
    await Promise.all(renamed);
    return result;
  }

  async list(shopId: string): Promise<{ items: BasketSummary[] }> {
    const items: BasketSummary[] = [];
    for (const { firm, line } of await this.lines(shopId)) {
      let last = items.at(-1);
      if (last?.firm.id !== firm.id) items.push((last = { firm, lines: 0, total: 0 }));
      last.lines += 1;
      last.total += line.product?.sum ?? 0;
    }
    return { items };
  }

  /** One basket, also an empty one. A firm that is not there is P40; so is a blocked one with nothing in the basket. */
  async one(shopId: string, firmId: string): Promise<Basket> {
    const [row] = UUID.test(firmId)
      ? await this.db.select({ id: accounts.id, name: accounts.name, logoId: files.id, cardNumber: accounts.cardNumber, contactPhone: accounts.contactPhone, status: accounts.status }).from(accounts)
        .leftJoin(files, and(eq(files.accountId, accounts.id), eq(files.kind, 'logo')))
        .where(and(eq(accounts.id, firmId), knownFirm))
      : [];
    if (!row) throw new ApiError(404, 'P40');
    const lines = (await this.lines(shopId, row.id)).map(({ line }) => line);
    const blocked = row.status === 'blocked';
    if (blocked && !lines.length) throw new ApiError(404, 'P40');
    // Only the choice leaves the server, never the card or the number (004 Must NOT).
    const { id, name, logoId } = row;
    return { firm: { id, name, logoId: blocked ? null : logoId }, lines, total: lines.reduce((sum, line) => sum + (line.product?.sum ?? 0), 0), payments: blocked ? [] : paymentsOf(row) };
  }

  /** The shop's own line; undefined when there is no such line. Another shop's is refused (AC33). */
  private async own(shopId: string, id: string) {
    const [line] = UUID.test(id) ? await this.db.select().from(basketLines).where(eq(basketLines.id, id)) : [];
    if (line && line.shopId !== shopId) throw new ApiError(403, 'P26');
    return line;
  }

  /** A new quantity. A line whose product is gone, or that is gone itself, keeps nothing (AC39). */
  async change(shopId: string, id: string, body: unknown): Promise<Basket> {
    const quantity = quantityFrom(body);
    const line = await this.own(shopId, id);
    if (!line?.productId) throw new ApiError(409, 'P41');
    const [row] = await this.db.select(getTableColumns(products)).from(products)
      .innerJoin(accounts, eq(accounts.id, products.firmId))
      .where(and(eq(products.id, line.productId), visibleProduct));
    const price = row && unitPrice(toShopProduct(row, this.today()), line.unit);
    if (!row || price === null) throw new ApiError(409, 'P41');
    const changed = await this.db.update(basketLines)
      .set({ quantity, seenPrice: seen(body, 'seenPrice') ?? price!, seenPieces: line.unit === 'box' ? seen(body, 'seenPieces') ?? row.piecesPerBox : null, name: row.name })
      .where(eq(basketLines.id, line.id))
      .returning({ id: basketLines.id });
    if (!changed.length) throw new ApiError(409, 'P41');
    return this.one(shopId, line.firmId);
  }

  /** A line that is already gone counts as removed (plan D8). */
  async remove(shopId: string, id: string) {
    const line = await this.own(shopId, id);
    if (line) await this.db.delete(basketLines).where(eq(basketLines.id, line.id));
    return {};
  }

  async add(shopId: string, body: unknown): Promise<{ quantity: number }> {
    const key = text(body, 'key');
    if (!UUID.test(key)) throw new ApiError(400, 'P28', { field: 'key' });
    const unit = field(body, 'unit');
    if (!isUnit(unit)) throw new ApiError(400, 'P46', { field: 'unit' });
    const quantity = quantityFrom(body);
    const productId = text(body, 'productId');
    if (!UUID.test(productId)) throw new ApiError(409, 'P41');
    const now = this.clock.now();

    return this.db.transaction(async (tx) => {
      await tx.delete(basketAdds).where(and(eq(basketAdds.shopId, shopId), lt(basketAdds.createdAt, new Date(now.getTime() - 24 * 3600_000))));
      // The same key at the same moment waits here for the first one (AC19). A refusal below takes the key back.
      const [fresh] = await tx.insert(basketAdds).values({ shopId, key, createdAt: now }).onConflictDoNothing().returning();
      // Held until the end, so it cannot be hidden or deleted in between (plan D7).
      const [row] = await tx.select(getTableColumns(products)).from(products)
        .innerJoin(accounts, eq(accounts.id, products.firmId))
        .where(and(eq(products.id, productId), visibleProduct))
        .for('share', { of: products });
      const line = and(eq(basketLines.shopId, shopId), eq(basketLines.productId, productId), eq(basketLines.unit, unit));
      if (!fresh) {
        const [done] = await tx.select({ quantity: basketLines.quantity }).from(basketLines).where(line);
        return { quantity: done?.quantity ?? quantity };
      }
      const price = row && unitPrice(toShopProduct(row, this.today()), unit);
      if (!row || price === null) throw new ApiError(409, 'P41');
      const last = { seenPrice: seen(body, 'seenPrice') ?? price!, seenPieces: unit === 'box' ? seen(body, 'seenPieces') ?? row.piecesPerBox : null, name: row.name };
      const [saved] = await tx.insert(basketLines)
        .values({ shopId, firmId: row.firmId, productId, unit, quantity, ...last, createdAt: now })
        .onConflictDoUpdate({
          target: [basketLines.shopId, basketLines.productId, basketLines.unit],
          set: { ...last, quantity: sql`${basketLines.quantity} + ${quantity}` },
          setWhere: sql`${basketLines.quantity} + ${quantity} <= 10000`,
        })
        .returning({ quantity: basketLines.quantity });
      if (saved) return saved;
      const [full] = await tx.select({ quantity: basketLines.quantity }).from(basketLines).where(line);
      throw new ApiError(409, 'P47', { field: 'quantity', params: { count: String(full!.quantity) } });
    });
  }
}
