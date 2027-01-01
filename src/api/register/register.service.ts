import { location, textField, type Lang } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, files, type Role } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { checkDocuments, checkPhoto, type CheckedFile } from '../files/checks.js';
import { FILES, type FileStore } from '../files/store.js';
import { field, langFrom } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import type { ShopUpload } from './multipart.js';

interface Application {
  role: Exclude<Role, 'admin'>;
  name: string;
  lang: Lang;
  address?: string;
  lat?: number;
  lng?: number;
}
type Attachment = CheckedFile & { kind: 'document' | 'photo' };

const required = (value: unknown, name: string): string => {
  if (typeof value !== 'string' || !value.trim()) throw new ApiError(400, 'P10', { field: name });
  const parsed = textField.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'P28', { field: name });
  return parsed.data;
};

@Injectable()
export class RegisterService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FILES) private readonly store: FileStore,
  ) {}

  firm(phone: string, body: unknown) {
    return this.submit(phone, { role: 'firm', name: required(field(body, 'name'), 'name'), lang: langFrom(body) }, []);
  }

  shop(phone: string, form: ShopUpload) {
    const name = required(form.body.name, 'name');
    const address = required(form.body.address, 'address');
    const point = location.safeParse(form.body);
    if (form.body.lat === undefined || form.body.lat === '' || form.body.lng === undefined || form.body.lng === '' || !point.success) {
      throw new ApiError(400, 'P10', { field: 'location' });
    }
    if (!form.documents.length) throw new ApiError(400, 'P10', { field: 'documents' });
    if (!form.photo) throw new ApiError(400, 'P10', { field: 'photo' });
    const attachments: Attachment[] = [
      ...checkDocuments(form.documents).map((file) => ({ ...file, kind: 'document' as const })),
      { ...checkPhoto(form.photo), kind: 'photo' },
    ];
    return this.submit(phone, { role: 'shop', name, address, ...point.data, lang: langFrom(form.body) }, attachments);
  }

  /** All or nothing: the new request replaces a rejected one, and a failure leaves no row and no file behind. */
  private async submit(phone: string, application: Application, attachments: Attachment[]) {
    const saved: (Attachment & { storedName: string })[] = [];
    const replaced: string[] = [];
    try {
      for (const file of attachments) saved.push({ ...file, storedName: await this.store.put(file.buffer) });
      await this.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`account:${phone}`}, 0))`);
        const [old] = await tx.select().from(accounts).where(eq(accounts.phone, phone)).for('update');
        if (old?.status === 'pending') throw new ApiError(409, 'P07');
        if (old?.status === 'approved' || old?.status === 'blocked') throw new ApiError(409, 'P08');
        if (old) {
          const oldFiles = await tx.select({ name: files.storedName }).from(files).where(eq(files.accountId, old.id));
          replaced.push(...oldFiles.map((f) => f.name));
          await tx.delete(accounts).where(eq(accounts.id, old.id));
        }
        const [account] = await tx.insert(accounts)
          .values({ ...application, phone, status: 'pending', submittedAt: this.clock.now() })
          .returning({ id: accounts.id });
        if (saved.length) {
          await tx.insert(files).values(saved.map((f) => ({
            accountId: account!.id, kind: f.kind, mime: f.mime, bytes: f.size, storedName: f.storedName, originalName: f.originalname.slice(0, 200),
          })));
        }
      });
    } catch (error) {
      await Promise.all(saved.map((f) => this.store.remove(f.storedName)));
      throw error;
    }
    await Promise.all(replaced.map((name) => this.store.remove(name)));
  }
}
