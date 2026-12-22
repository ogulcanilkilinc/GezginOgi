// Keeps the open plan in step with its shared copy while it is shared
import { useEffect, useRef, useState } from 'react';
import { getAccount } from './account';
import { fetchSharedTrip, pushSharedTrip, sharedData, fingerprint } from './sharedTrips';

const SEEN_KEY = 'gezginogi_shared_seen_v1';
const POLL_MS = 20000;

const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
  } catch (e) {
    return {};
  }
};
export function rememberShared(id, data) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ ...readSeen(), [id]: fingerprint(data) }));
  } catch (e) {}
}

export function useSharedTrip({ plan, places, applyRemote, disabled }) {
  const [status, setStatus] = useState('');
  const latest = useRef({});
  latest.current = { plan, places, applyRemote };
  const busy = useRef(false);
  const shareId = plan.shared?.id;
  const active = !!shareId && !disabled && places.length > 0;

  const sync = async () => {
    if (busy.current || !active || document.visibilityState !== 'visible') return;
    if (!getAccount()) {
      setStatus('Ortak geziyi eşitlemek için giriş yap.');
      return;
    }
    busy.current = true;
    try {
      const { plan: p, places: all } = latest.current;
      const local = sharedData(p, all);
      const seen = readSeen()[shareId];
      if (seen && fingerprint(local) !== seen) {
        // Changed here since the last exchange: send it
        await pushSharedTrip(shareId, local);
        rememberShared(shareId, local);
      } else {
        const row = await fetchSharedTrip(shareId);
        if (!row) {
          setStatus('Bu ortak gezi artık paylaşılmıyor.');
          return;
        }
        const now = latest.current.plan;
        // An edit made while the answer was on its way wins and goes out next round
        if (now.shared?.id !== shareId || fingerprint(sharedData(now, all)) !== fingerprint(local)) return;
        rememberShared(shareId, row.data);
        if (fingerprint(row.data) !== fingerprint(local)) latest.current.applyRemote(shareId, row.data);
      }
      setStatus('✓ Ortak gezi güncel');
    } catch (e) {
      setStatus(e.message);
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    setStatus('');
    if (!active) return undefined;
    sync();
    const timer = setInterval(sync, POLL_MS);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('online', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('online', sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareId, active]);

  const signature = active ? fingerprint(sharedData(plan, places)) : '';
  useEffect(() => {
    if (!active) return undefined;
    const t = setTimeout(sync, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return status;
}
