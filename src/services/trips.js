// Several trip plans in one synced document. The open plan stays where the single plan used to be
// (ids, days, name, startDate), the rest wait in "others".

const newId = () => `gezi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function cleanPlan(p = {}) {
  return {
    id: p.id || 'gezi-ilk',
    createdAt: p.createdAt || 0,
    ids: Array.isArray(p.ids) ? p.ids : [],
    days: p.days || {},
    name: p.name || '',
    startDate: p.startDate || '',
    done: !!p.done,
    shared: p.shared || null
  };
}

export const isBlankPlan = (p) => p.ids.length === 0 && !p.name && !p.startDate && !p.shared;

// Splits a stored document (old or new shape) into the stop list and everything else
export function splitDoc(doc) {
  const { ids, ...meta } = cleanPlan(doc || {});
  meta.others = ((doc && doc.others) || []).map(cleanPlan);
  return { ids, meta };
}

export function allPlans(ids, meta) {
  const { others = [], ...active } = meta;
  return [cleanPlan({ ...active, ids }), ...others.map(cleanPlan)].sort((a, b) => a.createdAt - b.createdAt);
}

const assemble = (active, others) => splitDoc({ ...active, others });

export function openPlan(ids, meta, planId) {
  const plans = allPlans(ids, meta);
  const target = plans.find((p) => p.id === planId);
  if (!target) return { ids, meta };
  return assemble(target, plans.filter((p) => p.id !== planId && !isBlankPlan(p)));
}

export function addPlan(ids, meta, partial = {}) {
  const current = allPlans(ids, meta).filter((p) => !isBlankPlan(p));
  return assemble(cleanPlan({ ...partial, id: newId(), createdAt: Date.now() }), current);
}

export function removePlan(ids, meta, planId) {
  const activeId = meta.id || 'gezi-ilk';
  const rest = allPlans(ids, meta).filter((p) => p.id !== planId);
  const next = rest.find((p) => p.id === activeId) || rest.find((p) => !p.done) || rest[0];
  if (!next) return assemble(cleanPlan({ id: newId(), createdAt: Date.now() }), []);
  return assemble(next, rest.filter((p) => p.id !== next.id));
}

export const planTitle = (p) => p.name || (p.ids.length ? `Adsız gezi (${p.ids.length} durak)` : 'Yeni gezi');

export const planDayCount = (p) => Math.max(1, ...p.ids.map((id, i) => p.days[id] || Math.floor(i / 3) + 1));

export const stopDay = (p, id) => p.days[id] || Math.floor(p.ids.indexOf(id) / 3) + 1;

// 1 on the start date, 2 the next day...; null when there is no date
export function tripDayToday(startDate, now = new Date()) {
  if (!startDate) return null;
  const start = new Date(`${startDate}T12:00:00`);
  if (isNaN(start)) return null;
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  return Math.round((today - start) / 86400000) + 1;
}
