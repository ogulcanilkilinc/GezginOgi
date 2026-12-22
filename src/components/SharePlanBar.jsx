import React, { useState } from 'react';
import { getAccount } from '../services/account';
import { createSharedTrip, joinSharedTrip, stopSharing, sharedData } from '../services/sharedTrips';
import { rememberShared } from '../services/useSharedTrip';

// Invite a friend to the open plan, or join theirs with a code
export default function SharePlanBar({ plan, places, status, onShared, onJoined, onStopped, onOpenAccount }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const signedIn = !!getAccount();

  const run = async (fn) => {
    setWorking(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setWorking(false);
    }
  };

  const share = () => run(async () => {
    const data = sharedData(plan, places);
    const s = await createSharedTrip(data);
    rememberShared(s.id, data);
    onShared(s);
  });

  const join = () => run(async () => {
    const r = await joinSharedTrip(code);
    rememberShared(r.share.id, r.data);
    onJoined(r);
    setCode('');
  });

  const stop = () => {
    const question = plan.shared.owner
      ? 'Ortak paylaşım kapatılsın mı? Arkadaşların artık değişiklikleri göremez; gezi sende kalır.'
      : 'Ortak geziden ayrılmak istiyor musun? Planın kopyası sende kalır.';
    if (window.confirm(question)) run(async () => { await stopSharing(plan.shared); onStopped(); });
  };

  const button = 'px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-800 text-sky-300 disabled:opacity-40';

  return (
    <div className="px-4 sm:px-6 py-2 border-b border-slate-800 bg-slate-900/60 flex flex-wrap items-center gap-2 text-xs text-slate-300 print:hidden">
      <span className="font-semibold">👥 Arkadaşla planla:</span>
      {!signedIn ? (
        <button onClick={onOpenAccount} className={button}>Önce giriş yap</button>
      ) : plan.shared ? (
        <>
          <span>Davet kodu <strong className="text-amber-300 select-all">{plan.shared.code}</strong></span>
          <button onClick={() => navigator.clipboard?.writeText(plan.shared.code).catch(() => {})} className={button}>Kopyala</button>
          <button onClick={stop} disabled={working} className={button}>{plan.shared.owner ? 'Paylaşımı kapat' : 'Ayrıl'}</button>
          <span role="status" className="text-slate-400">{status}</span>
        </>
      ) : (
        <>
          <button onClick={share} disabled={working || plan.ids.length === 0} className={button}>Bu geziyi paylaş</button>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="davet kodu"
            aria-label="Davet kodu"
            className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 w-32 text-xs text-white"
          />
          <button onClick={join} disabled={working || code.trim().length < 8} className={button}>Katıl</button>
        </>
      )}
      {error && <span role="alert" className="text-rose-300">{error}</span>}
    </div>
  );
}
