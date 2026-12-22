import React, { useState } from 'react';
import { tripDayToday, stopDay, planDayCount, planTitle } from '../services/trips';
import { closedMuseumsOn } from '../data/museumInfo';

const directions = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.coords[0]},${p.coords[1]}`;

// The phone view used on the road: today's stops, the next one large, one tap to mark it visited
export default function TodayModal({ isOpen, onClose, plan, places, onToggleVisited, onSelectPlace, onOpenPlanner }) {
  const [pickedDay, setPickedDay] = useState(null);
  if (!isOpen) return null;

  const stops = plan.ids.map((id) => places.find((p) => p.id === id)).filter(Boolean);
  const dayCount = stops.length ? planDayCount(plan) : 1;
  const today = tripDayToday(plan.startDate);
  const inTrip = today !== null && today >= 1 && today <= dayCount;
  const day = Math.min(pickedDay || (inTrip ? today : 1), dayCount);
  const list = stops.filter((p) => stopDay(plan, p.id) === day);
  const next = list.find((p) => !p.visited);
  const doneCount = list.filter((p) => p.visited).length;
  const dayDate = plan.startDate ? new Date(`${plan.startDate}T12:00:00`) : null;
  dayDate?.setDate(dayDate.getDate() + day - 1);
  const closed = list.flatMap((p) => closedMuseumsOn(p.id, dayDate));

  const open = (p) => {
    onSelectPlace(p);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[660] flex justify-center bg-slate-950/90 sm:p-6">
      <div role="dialog" aria-label="Bugün" className="bg-slate-900 text-slate-100 w-full max-w-lg h-full flex flex-col sm:rounded-3xl border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate">📍 {inTrip && day === today ? 'Bugün' : `${day}. Gün`} · {planTitle(plan)}</h2>
            <p className="text-xs text-slate-400">
              {list.length ? `${doneCount}/${list.length} durak görüldü` : 'Bu günde durak yok'}
              {today !== null && today < 1 && ` · geziye ${1 - today} gün var`}
            </p>
          </div>
          <button onClick={onClose} aria-label="Kapat" className="p-2 text-slate-400 hover:text-white text-lg">✕</button>
        </div>

        {dayCount > 1 && (
          <div className="px-4 py-2 flex gap-1.5 overflow-x-auto border-b border-slate-800 shrink-0">
            {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                onClick={() => setPickedDay(d)}
                aria-pressed={d === day}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${d === day ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                {d}. Gün{d === today ? ' •' : ''}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {stops.length === 0 && (
            <div className="text-center py-10 space-y-3">
              <p className="text-sm text-slate-300">Bu gezide henüz durak yok.</p>
              <button onClick={onOpenPlanner} className="bg-amber-500 text-slate-950 font-bold text-sm px-4 py-2.5 rounded-xl">Gezi planlayıcıyı aç</button>
            </div>
          )}

          {closed.length > 0 && (
            <p role="alert" className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-3 text-xs text-rose-200">
              ⚠️ Bu gün kapalı: {closed.join(', ')}. Başka bir güne taşımayı düşün.
            </p>
          )}

          {next && (
            <div className="rounded-2xl border border-amber-500/50 bg-slate-950 p-4 space-y-3">
              <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wide">Sıradaki durak</p>
              <button onClick={() => open(next)} className="block text-left">
                <span className="text-lg font-bold">{next.name}</span>
                <span className="block text-xs text-slate-400">{next.city}</span>
              </button>
              {next.localSpecialties && <p className="text-xs text-amber-200/90">🍽️ {next.localSpecialties.replace(/\*\*/g, '')}</p>}
              <div className="grid grid-cols-2 gap-2">
                {next.coords && (
                  <a href={directions(next)} target="_blank" rel="noreferrer" className="bg-amber-500 text-slate-950 font-bold text-sm py-3 rounded-xl text-center">🧭 Yol tarifi</a>
                )}
                <button onClick={() => onToggleVisited(next.id)} className="bg-emerald-500 text-slate-950 font-bold text-sm py-3 rounded-xl">✓ Gittim</button>
              </div>
            </div>
          )}

          {list.length > 0 && !next && <p className="text-center text-sm text-emerald-300 py-3">🎉 Bu günün bütün duraklarını gördün.</p>}

          {list.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <button
                onClick={() => onToggleVisited(p.id)}
                aria-label={p.visited ? `${p.name}: işareti kaldır` : `${p.name}: gittim`}
                className={`w-9 h-9 rounded-full shrink-0 font-bold text-sm ${p.visited ? 'bg-emerald-500 text-slate-950' : 'border border-slate-600 text-slate-400'}`}
              >
                {p.visited ? '✓' : i + 1}
              </button>
              <button onClick={() => open(p)} className="flex-1 text-left min-w-0">
                <span className={`block text-sm font-semibold truncate ${p.visited ? 'text-slate-500 line-through' : ''}`}>{p.name}</span>
                <span className="block text-[11px] text-slate-500 truncate">{p.city}</span>
              </button>
              {p.coords && (
                <a href={directions(p)} target="_blank" rel="noreferrer" aria-label={`${p.name} yol tarifi`} className="p-2 text-base">🧭</a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
