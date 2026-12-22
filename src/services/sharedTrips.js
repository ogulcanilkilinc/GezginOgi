// A trip plan several accounts can edit. The server row holds name, date, stops and days; the newest
// save wins. Places a user added by themself are left out: the others do not have them.
import { accountFetch, getAccount } from './account';

async function rest(path, init) {
  const res = await accountFetch(`/rest/v1/${path}`, init);
  if (!res.ok) throw new Error(res.status === 401 ? 'Oturum süresi dolmuş, yeniden giriş yap.' : 'Sunucuya ulaşılamadı.');
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export function sharedData(plan, places) {
  const custom = new Set(places.filter((p) => p.isCustom).map((p) => p.id));
  const ids = plan.ids.filter((id) => !custom.has(id));
  const days = {};
  ids.forEach((id) => {
    if (plan.days[id]) days[id] = plan.days[id];
  });
  return { name: plan.name || '', startDate: plan.startDate || '', ids, days };
}

// Stable text form, so key order from the database does not look like a change
export const fingerprint = (d) =>
  JSON.stringify([d.name || '', d.startDate || '', d.ids || [], (d.ids || []).map((id) => (d.days || {})[id] || 0)]);

export async function createSharedTrip(data) {
  const rows = await rest('gz_shared_trips?select=id,code', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ data })
  });
  return { id: rows[0].id, code: rows[0].code, owner: true };
}

export async function fetchSharedTrip(id) {
  const rows = await rest(`gz_shared_trips?id=eq.${encodeURIComponent(id)}&select=id,code,owner,data`);
  return rows[0] || null;
}

export async function joinSharedTrip(code) {
  const id = await rest('rpc/gz_join_trip', { method: 'POST', body: JSON.stringify({ invite: code }) });
  if (!id) throw new Error('Bu kodla bir gezi bulunamadı.');
  const row = await fetchSharedTrip(id);
  return { share: { id, code: row.code, owner: row.owner === getAccount()?.id }, data: row.data };
}

export const pushSharedTrip = (id, data) =>
  rest(`gz_shared_trips?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ data, updated_at: new Date().toISOString() })
  });

// The owner removes the shared trip for everyone; a member only leaves it
export function stopSharing(share) {
  return share.owner
    ? rest(`gz_shared_trips?id=eq.${encodeURIComponent(share.id)}`, { method: 'DELETE' })
    : rest(`gz_trip_members?trip_id=eq.${encodeURIComponent(share.id)}`, { method: 'DELETE' });
}
