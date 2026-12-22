import React from 'react';
import { MUSEUM_INFO, MUSEUM_CHECKED } from '../data/museumInfo';

export default function MuseumCard({ placeId }) {
  const list = MUSEUM_INFO[placeId];
  if (!list) return null;
  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-slate-700 space-y-2">
      <h4 className="font-bold text-sky-900">🏛️ Müze bilgisi</h4>
      {list.map((m) => (
        <p key={m.name}>
          <strong>{m.name}:</strong> {m.note}{' '}
          <a href={m.url} target="_blank" rel="noreferrer" className="text-sky-700 underline">Resmi site</a>
        </p>
      ))}
      <p className="text-[10px] text-slate-500">Son kontrol: {MUSEUM_CHECKED}. Tatil günleri ve saatler değişebilir.</p>
    </div>
  );
}
