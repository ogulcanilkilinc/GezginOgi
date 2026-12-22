import React, { useEffect, useRef, useState } from 'react';
import { isMuseum } from '../data/placeInsights';

export function yearStats(places, tasted, year) {
  const visited = places.filter((p) => p.visited && (p.visitedDate || '').startsWith(year));
  const unique = (list) => [...new Set(list.filter(Boolean))];
  return {
    places: visited.length,
    countries: unique(visited.map((p) => p.country || 'Türkiye')),
    cities: unique(visited.map((p) => p.city)),
    museums: visited.filter(isMuseum).length,
    dishes: Object.values(tasted).filter((d) => (d.date || '').startsWith(year)).length,
    highlights: [...visited]
      .sort((a, b) => (b.userRating || 0) - (a.userRating || 0) || Number(b.favorite) - Number(a.favorite))
      .slice(0, 3)
      .map((p) => p.name)
  };
}

const fit = (ctx, text, width) => {
  let t = text;
  while (ctx.measureText(t).width > width && t.length > 4) t = `${t.slice(0, -2)}…`;
  return t;
};

// Drawn on a canvas (no outside images), so the same picture can be downloaded or shared
function draw(canvas, s, year) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  c.fillStyle = '#0e1728';
  c.fillRect(0, 0, W, canvas.height);
  c.textAlign = 'center';
  c.fillStyle = '#f59e0b';
  c.font = 'bold 54px system-ui, sans-serif';
  c.fillText('GezginOgi', W / 2, 130);
  c.fillStyle = '#ffffff';
  c.font = 'bold 150px system-ui, sans-serif';
  c.fillText(year, W / 2, 300);
  c.fillStyle = '#94a3b8';
  c.font = '40px system-ui, sans-serif';
  c.fillText('yılında keşfettiklerim', W / 2, 365);
  const cells = [
    [s.places, 'yer'], [s.countries.length, 'ülke'], [s.cities.length, 'şehir'],
    [s.museums, 'müze'], [s.dishes, 'lezzet']
  ];
  cells.forEach(([n, label], i) => {
    const x = i < 3 ? (W / 3) * i + W / 6 : (W / 2) * (i - 3) + W / 4;
    const y = i < 3 ? 540 : 760;
    c.fillStyle = '#fbbf24';
    c.font = 'bold 110px system-ui, sans-serif';
    c.fillText(String(n), x, y);
    c.fillStyle = '#cbd5e1';
    c.font = '38px system-ui, sans-serif';
    c.fillText(label, x, y + 55);
  });
  if (s.highlights.length) {
    c.fillStyle = '#94a3b8';
    c.font = 'bold 34px system-ui, sans-serif';
    c.fillText('Öne çıkanlar', W / 2, 940);
    c.fillStyle = '#ffffff';
    c.font = '36px system-ui, sans-serif';
    s.highlights.forEach((name, i) => c.fillText(fit(c, name, W - 120), W / 2, 1010 + i * 65));
  }
}

export default function YearCardModal({ isOpen, onClose, places, tasted }) {
  const thisYear = String(new Date().getFullYear());
  const [year, setYear] = useState(thisYear);
  const canvasRef = useRef(null);
  const years = [...new Set([thisYear, ...places.filter((p) => p.visited && p.visitedDate).map((p) => p.visitedDate.slice(0, 4))])]
    .sort()
    .reverse();
  const stats = isOpen ? yearStats(places, tasted, year) : null;

  useEffect(() => {
    if (isOpen && canvasRef.current) draw(canvasRef.current, stats, year);
  });

  if (!isOpen) return null;

  const fileName = `gezginogi-${year}.png`;
  const toBlob = () => new Promise((resolve) => canvasRef.current.toBlob(resolve, 'image/png'));
  const download = async () => {
    const url = URL.createObjectURL(await toBlob());
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  const share = async () => {
    const file = new File([await toBlob()], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
    else download();
  };

  return (
    <div className="fixed inset-0 z-[670] flex items-center justify-center p-3 bg-slate-950/90">
      <div role="dialog" aria-label="Yıl özeti" className="bg-slate-900 border border-slate-800 rounded-3xl p-4 w-full max-w-sm max-h-[92vh] overflow-y-auto space-y-3 text-slate-100">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">✨ Yıl özeti</h2>
          <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Yıl" className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-sm">
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
          <button onClick={onClose} aria-label="Kapat" className="p-1 text-slate-400 hover:text-white">✕</button>
        </div>
        <canvas ref={canvasRef} width={900} height={1200} className="w-full rounded-2xl" />
        {stats.places === 0 && <p className="text-xs text-slate-400">{year} için gidildi işaretli yer yok. Bir yeri “gittim” diye işaretleyince kart dolar.</p>}
        <div className="grid grid-cols-2 gap-2">
          <button onClick={share} className="bg-amber-500 text-slate-950 font-bold text-sm py-2.5 rounded-xl">Paylaş</button>
          <button onClick={download} className="bg-slate-800 border border-slate-700 font-semibold text-sm py-2.5 rounded-xl">İndir</button>
        </div>
      </div>
    </div>
  );
}
