'use client';

import type { Map as LeafletMap, Marker, TileLayer } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import { useText } from '../i18n/context';
import { Message } from './parts';

export interface Point { lat: number; lng: number }
const DUSHANBE: Point = { lat: 38.5598, lng: 68.787 };
const PIN = '<svg width="40" height="50" viewBox="0 0 40 50"><path d="M20 49C8 33 3 27 3 19a17 17 0 0 1 34 0c0 8-5 14-17 30z" fill="#4a32f0" stroke="#fff" stroke-width="2.5"/><circle cx="20" cy="19" r="6.5" fill="#fff"/></svg>';

/** A map with one point. With `onChange` the point is set by a press on the map and moved by dragging it. */
export function PlaceMap({ tiles, point, onChange, bad }: { tiles: string; point?: Point; onChange?: (point: Point) => void; bad?: boolean }) {
  const t = useText();
  const box = useRef<HTMLDivElement>(null);
  const parts = useRef<{ map: LeafletMap; layer: TileLayer; put: (point: Point) => void }>(undefined);
  const latest = useRef({ point, onChange });
  const [failed, setFailed] = useState(false);
  useEffect(() => { latest.current = { point, onChange }; });

  useEffect(() => {
    let gone = false;
    void import('leaflet').then(({ default: L }) => {
      if (gone || !box.current) return;
      const editable = Boolean(latest.current.onChange);
      const map = L.map(box.current, { scrollWheelZoom: false }).setView(latest.current.point ?? DUSHANBE, latest.current.point ? 16 : 12);
      map.attributionControl.setPrefix(false);
      let shown = 0;
      const layer = L.tileLayer(tiles, { maxZoom: 19, attribution: '© OpenStreetMap' })
        .on('tileload', () => { shown += 1; setFailed(false); })
        .on('tileerror', () => { if (!shown) setFailed(true); })
        .addTo(map);
      let marker: Marker | undefined;
      const put = (to: Point) => {
        if (marker) return void marker.setLatLng(to);
        marker = L.marker(to, { draggable: editable, keyboard: false, title: t.place, icon: L.divIcon({ className: 'pin', html: PIN, iconSize: [40, 50], iconAnchor: [20, 49] }) }).addTo(map);
        marker.on('dragend', () => { const { lat, lng } = marker!.getLatLng(); latest.current.onChange?.({ lat, lng }); });
      };
      if (latest.current.point) put(latest.current.point);
      if (editable) map.on('click', ({ latlng }) => latest.current.onChange?.({ lat: latlng.lat, lng: latlng.wrap().lng }));
      parts.current = { map, layer, put };
    });
    return () => { gone = true; parts.current?.map.remove(); parts.current = undefined; };
  }, [tiles, t.place]);

  const { lat, lng } = point ?? {};
  useEffect(() => {
    if (lat === undefined || lng === undefined || !parts.current) return;
    const { map, put } = parts.current;
    put({ lat, lng });
    // A point from the phone's own location can be far from what the map shows.
    if (!map.getBounds().contains({ lat, lng })) map.setView({ lat, lng }, 16);
  }, [lat, lng]);

  function again() {
    setFailed(false);
    parts.current?.layer.redraw();
  }

  return (
    <div className={bad ? 'map bad' : 'map'}>
      <div className="map-box" ref={box} role="group" aria-label={t.map} />
      {failed && <div className="map-problem" role="alert"><span><Message code="P28" /></span><button type="button" className="button plain" onClick={again}>{t.retry}</button></div>}
    </div>
  );
}
