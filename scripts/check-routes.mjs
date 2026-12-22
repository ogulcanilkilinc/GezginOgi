// Fails when a themed route or museum entry points at a place that is not in the guide
import fs from 'node:fs';
import { THEMED_ROUTES } from '../src/data/themedRoutes.js';
import { MUSEUM_INFO } from '../src/data/museumInfo.js';
const data = JSON.parse(fs.readFileSync(new URL('../public/data/places.json', import.meta.url)));
const have = new Set((Array.isArray(data) ? data : data.places).map((p) => p.id));
const missing = [...THEMED_ROUTES.flatMap((r) => r.ids), ...Object.keys(MUSEUM_INFO)].filter((id) => !have.has(id));
console.log(missing.length ? `Eksik: ${missing.join(', ')}` : 'Tüm kimlikler rehberde var.');
process.exit(missing.length ? 1 : 0);
