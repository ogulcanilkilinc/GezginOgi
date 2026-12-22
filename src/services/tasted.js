// Famous dishes the user has tried: { items: { "cağ kebabı": { name, city, date } } }
const KEY = 'gezginogi_tasted_v1';

export const dishKey = (name) => name.toLocaleLowerCase('tr').trim();

export function readTasted() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (t && t.items) return t;
  } catch (e) {}
  return { items: {} };
}

export function writeTasted(t) {
  try {
    localStorage.setItem(KEY, JSON.stringify(t));
  } catch (e) {}
}

export function toggleTasted(t, name, city) {
  const items = { ...t.items };
  const key = dishKey(name);
  if (items[key]) delete items[key];
  else items[key] = { name, city: city || '', date: new Date().toISOString().slice(0, 10) };
  return { items };
}

export const mergeTasted = (a, b) => ({ items: { ...(a?.items || {}), ...(b?.items || {}) } });
