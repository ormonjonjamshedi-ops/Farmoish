'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useText } from '../i18n/context';
import { showPhone } from '../lib/format';
import type { FileView } from '../lib/server-api';
import { Icon } from './icons';
import { PlaceMap } from './map';
import { RoleTag } from './parts';
import { Photo } from './photo';

export const Fact = ({ name, children }: { name: string; children: ReactNode }) => <div className="fact"><dt>{name}</dt><dd>{children}</dd></div>;

/** Who it is. `children` are more facts, for example the date of the request. */
export function WhoCard({ role, name, phone, children }: { role: 'firm' | 'shop'; name: string; phone: string; children?: ReactNode }) {
  const t = useText();
  return (
    <section className="card">
      <RoleTag role={role} />
      <dl className="stack tight"><Fact name={t.name}>{name}</Fact><Fact name={t.phone}>{showPhone(phone)}</Fact>{children}</dl>
    </section>
  );
}

export interface ShopView { address?: string; lat?: number; lng?: number; documents?: FileView[]; photo?: FileView | null }

/** A shop's documents and place: the shop sees its own, the admin sees the request's. */
export function ShopCards({ shop, tiles }: { shop: ShopView; tiles: string }) {
  const t = useText();
  return (
    <>
      <section className="card">
        <h2>{t.docs}</h2>
        {shop.documents?.map((file) => {
          const pdf = file.mime === 'application/pdf';
          return (
            <a key={file.id} className="file" href={`/files/${file.id}`} target="_blank">
              <span className={pdf ? 'tile bad' : 'tile shop'}><Icon name={pdf ? 'file' : 'image'} /></span><span className="grow strong">{file.name}</span><Icon name="next" size={20} />
            </a>
          );
        })}
      </section>
      <section className="card">
        <h2>{t.place}</h2>
        <PlaceMap tiles={tiles} point={{ lat: shop.lat!, lng: shop.lng! }} />
        <dl><Fact name={t.address}>{shop.address}</Fact></dl>
      </section>
    </>
  );
}

export function PhotoCard({ photo }: { photo?: FileView | null }) {
  const t = useText();
  return <section className="card"><h2>{t.photo}</h2>{photo && <Photo id={photo.id} />}</section>;
}

/** An approved firm for the admin: its logo, if there is one, and the way to its catalogue (002-AC30). */
export function FirmCard({ id, logo }: { id: string; logo?: { id: string } | null }) {
  const t = useText();
  return (
    <section className="card logo-card">
      {logo && <><h2>{t.logo}</h2><img className="picture" src={`/api/files/${logo.id}`} alt={t.logo} /></>}
      <Link className="button plain" href={`/admin/firms/${id}/catalogue`}><Icon name="box" size={20} />{t.catalogue}</Link>
    </section>
  );
}
