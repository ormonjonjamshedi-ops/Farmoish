import { checkProduct, cleanCode, dushanbeDay, parsePrice, PRODUCT_FIELDS, type ProductForm, type ProductValue } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ne, sql } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { files, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { makePictures, type Pictures } from '../files/pictures.js';
import { FILES, removeUnused, type FileStore } from '../files/store.js';
import type { PictureUpload } from '../files/upload.js';
import { field } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { catalogue, toView } from './view.js';

type Product = typeof products.$inferSelect;
type Target = { id: string } | { key: string };
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const text = (body: unknown, name: string) => {
  const value = field(body, name);
  return typeof value === 'string' ? value : '';
};

const formOf = (body: unknown, photo: boolean): ProductForm => ({
  photo, name: text(body, 'name'), description: text(body, 'description'), code: text(body, 'code'), boxPrice: text(body, 'boxPrice'),
  piecesPerBox: text(body, 'piecesPerBox'), piecePrice: text(body, 'piecePrice'), discountPrice: text(body, 'discountPrice'), discountUntil: text(body, 'discountUntil'),
});

/**
 * A form opened on the last day of a discount and saved after it still carries the discount. Untouched, it is
 * dropped instead of refused (AC39, plan D5).
 */
function withoutEnded(form: ProductForm, old: Product | undefined, today: string): ProductForm {
  const ended = old?.discountUntil && old.discountUntil < today;
  if (!ended || form.discountUntil !== old.discountUntil || parsePrice(form.discountPrice) !== old.discountPrice) return form;
  return { ...form, discountPrice: '', discountUntil: '' };
}

/** The first mistake of the form; the site marks them all before it sends. */
function checked(form: ProductForm, today: string): ProductValue {
  const result = checkProduct(form, today);
  if (result.ok) return result.value;
  const name = PRODUCT_FIELDS.find((f) => result.errors[f])!;
  const { code, params } = result.errors[name]!;
  throw new ApiError(400, code, { field: name, ...(params && { params }) });
}

const columns = ({ discount, ...value }: ProductValue) => ({ ...value, discountPrice: discount?.price ?? null, discountUntil: discount?.until ?? null });

@Injectable()
export class ProductsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FILES) private readonly store: FileStore,
  ) {}

  private today() {
    return dushanbeDay(this.clock.now());
  }

  list(firmId: string, q: unknown) {
    return catalogue(this.db, firmId, this.today(), typeof q === 'string' ? cleanCode(q) : '');
  }

  async byCode(firmId: string, code: unknown) {
    const wanted = typeof code === 'string' ? cleanCode(code) : '';
    const [row] = wanted ? await this.db.select({ id: products.id }).from(products).where(and(eq(products.firmId, firmId), eq(products.code, wanted))) : [];
    return { id: row?.id ?? null };
  }

  /** The firm's own product. A foreign, deleted and unknown one are answered alike (AC35). */
  private async own(firmId: string, id: string): Promise<Product> {
    const [row] = UUID.test(id) ? await this.db.select().from(products).where(and(eq(products.firmId, firmId), eq(products.id, id))) : [];
    if (!row) throw new ApiError(403, 'P26');
    return row;
  }

  async one(firmId: string, id: string) {
    return toView(await this.own(firmId, id), this.today());
  }

  /** The form's key makes a repeated sending save onto the product the first one made (AC37). */
  add(firmId: string, upload: PictureUpload) {
    const key = text(upload.body, 'key');
    if (!UUID.test(key)) throw new ApiError(400, 'P28', { field: 'key' });
    return this.save(firmId, { key }, upload);
  }

  /** The whole form is sent again, the photo only when it changes (plan D6). */
  async change(firmId: string, id: string, upload: PictureUpload) {
    await this.own(firmId, id);
    return this.save(firmId, { id }, upload);
  }

  async hide(firmId: string, id: string, body: unknown) {
    const hidden = field(body, 'hidden');
    if (typeof hidden !== 'boolean') throw new ApiError(400, 'P28', { field: 'hidden' });
    const product = await this.own(firmId, id);
    await this.db.update(products).set({ hidden }).where(eq(products.id, product.id));
    return {};
  }

  /** For good: the rows go in one step, then the pictures. A leftover file could not be reached by anyone (plan D13). */
  async remove(firmId: string, id: string) {
    const names = await this.db.transaction(async (tx) => {
      const [product] = UUID.test(id) ? await tx.delete(products).where(and(eq(products.firmId, firmId), eq(products.id, id))).returning() : [];
      if (!product) throw new ApiError(403, 'P26');
      const [photo] = await tx.delete(files).where(eq(files.id, product.photoId)).returning();
      return photo ? [photo.storedName, photo.smallName!] : [];
    });
    await removeUnused(this.store, names);
    return {};
  }

  private async find(db: Db | Tx, firmId: string, target: Target): Promise<Product | undefined> {
    const wanted = 'id' in target ? eq(products.id, target.id) : eq(products.formKey, target.key);
    const [row] = await db.select().from(products).where(and(eq(products.firmId, firmId), wanted));
    return row;
  }

  /** All or nothing: a refusal or a fault leaves the earlier product and no new file. */
  private async save(firmId: string, target: Target, upload: PictureUpload) {
    const known = await this.find(this.db, firmId, target);
    const today = this.today();
    const value = checked(withoutEnded(formOf(upload.body, Boolean(upload.file || known)), known, today), today);
    const pictures: Pictures | undefined = upload.file && (await makePictures(upload.file, 'photo'));
    const saved: string[] = [];
    const replaced: string[] = [];
    let id: string;
    try {
      if (pictures) for (const content of [pictures.large, pictures.small]) saved.push(await this.store.put(content));
      id = await this.db.transaction(async (tx) => {
        // One save of a firm at a time, so two products cannot take one code (AC15).
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`products:${firmId}`}, 0))`);
        const old = await this.find(tx, firmId, target);
        // Deleted meanwhile: it is not made again.
        if (!old && 'id' in target) throw new ApiError(403, 'P26');
        if (value.code) {
          const [taken] = await tx.select({ id: products.id, name: products.name }).from(products)
            .where(and(eq(products.firmId, firmId), eq(products.code, value.code), old && ne(products.id, old.id)));
          if (taken) throw new ApiError(409, 'P29', { field: 'code', params: { name: taken.name }, productId: taken.id });
        }
        let photoId = old?.photoId;
        if (pictures) {
          const [photo] = await tx.insert(files).values({
            accountId: firmId, kind: 'product', mime: 'image/webp', bytes: pictures.large.length,
            storedName: saved[0]!, smallName: saved[1]!, originalName: 'photo.webp',
          }).returning({ id: files.id });
          photoId = photo!.id;
        }
        if (!old) {
          const [product] = await tx.insert(products)
            .values({ ...columns(value), firmId, formKey: (target as { key: string }).key, photoId: photoId!, createdAt: this.clock.now() })
            .returning({ id: products.id });
          return product!.id;
        }
        await tx.update(products).set({ ...columns(value), photoId: photoId! }).where(eq(products.id, old.id));
        if (pictures) {
          const [photo] = await tx.delete(files).where(eq(files.id, old.photoId)).returning();
          if (photo) replaced.push(photo.storedName, photo.smallName!);
        }
        return old.id;
      });
    } catch (error) {
      await removeUnused(this.store, saved);
      throw error;
    }
    // Only now: from here on the new pictures belong to the product, whatever happens to the old ones.
    await removeUnused(this.store, replaced);
    return { id };
  }
}
