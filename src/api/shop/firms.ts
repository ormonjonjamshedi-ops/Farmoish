import { cleanCode, dushanbeDay, type ShopFirm, type ShopFirmPage, type ShopProductPage } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, getTableColumns, or, sql, type SQL } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, basketLines, files, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { lower } from '../products/view.js';
import { DB } from '../tokens.js';
import { approvedFirm, toShopProduct, visibleProduct } from './visible.js';

const asked = (value: unknown) => (typeof value === 'string' ? cleanCode(value) : '');
const nameHas = (column: unknown, q: string) => sql`strpos(${lower(column)}, ${lower(q)}) > 0`;

/** What a shop sees of firms and their products (003). */
@Injectable()
export class ShopFirms {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  private today() {
    return dushanbeDay(this.clock.now());
  }

  private firms(where?: SQL) {
    return this.db
      .select({ id: accounts.id, name: accounts.name, phone: accounts.phone, logoId: files.id })
      .from(accounts)
      .leftJoin(files, and(eq(files.accountId, accounts.id), eq(files.kind, 'logo')))
      .where(and(approvedFirm, where))
      // The order of the database puts Ғ, Қ, Ҳ and Ҷ after Я (plan D10).
      .orderBy(sql`${accounts.name} collate "und-x-icu"`, accounts.id);
  }

  async list(q: unknown): Promise<{ items: ShopFirm[] }> {
    const wanted = asked(q);
    const rows = await this.firms(wanted ? nameHas(accounts.name, wanted) : undefined);
    return { items: rows.map(({ id, name, logoId }) => ({ id, name, logoId })) };
  }

  /** An approved firm; any other id gets the same P40. */
  async firm(id: string) {
    const [row] = UUID.test(id) ? await this.firms(eq(accounts.id, id)) : [];
    if (!row) throw new ApiError(404, 'P40');
    return row;
  }

  async page(id: string, q: unknown): Promise<ShopFirmPage> {
    const firm = await this.firm(id);
    const wanted = asked(q);
    const match = wanted ? or(nameHas(products.name, wanted), eq(products.code, wanted)) : undefined;
    const rows = await this.db.select().from(products)
      .where(and(eq(products.firmId, firm.id), eq(products.hidden, false), match))
      .orderBy(desc(products.createdAt), desc(products.id));
    const today = this.today();
    return { firm, items: rows.map((row) => toShopProduct(row, today)) };
  }

  async byCode(id: string, code: unknown) {
    const firm = await this.firm(id);
    const wanted = asked(code);
    const [row] = wanted
      ? await this.db.select({ id: products.id }).from(products)
        .where(and(eq(products.firmId, firm.id), eq(products.hidden, false), eq(products.code, wanted)))
      : [];
    return { id: row?.id ?? null };
  }

  /** A visible product; hidden, deleted and unknown get the same P31. */
  async product(shopId: string, id: string): Promise<ShopProductPage> {
    const [row] = UUID.test(id)
      ? await this.db.select(getTableColumns(products)).from(products)
        .innerJoin(accounts, eq(accounts.id, products.firmId))
        .where(and(eq(products.id, id), visibleProduct))
      : [];
    if (!row) throw new ApiError(404, 'P31');
    const { name, logoId } = await this.firm(row.firmId);
    const lines = await this.db.select().from(basketLines).where(and(eq(basketLines.shopId, shopId), eq(basketLines.productId, row.id)));
    const inBasket = { box: 0, piece: 0 };
    for (const line of lines) inBasket[line.unit] = line.quantity;
    return { product: toShopProduct(row, this.today()), firm: { id: row.firmId, name, logoId }, inBasket };
  }
}
