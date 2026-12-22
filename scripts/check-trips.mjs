// Checks the trip plan bookkeeping: old data keeps working, switching and deleting lose nothing
import assert from 'node:assert/strict';
import { splitDoc, addPlan, openPlan, removePlan, allPlans, tripDayToday, stopDay } from '../src/services/trips.js';

let { ids, meta } = splitDoc({ ids: ['a', 'b'], days: { a: 1 }, name: 'Eski', startDate: '' });
assert.equal(meta.others.length, 0);
({ ids, meta } = addPlan(ids, meta, { ids: ['c'], name: 'Yeni' }));
assert.deepEqual(ids, ['c']);
assert.equal(allPlans(ids, meta).length, 2);
({ ids, meta } = openPlan(ids, meta, 'gezi-ilk'));
assert.deepEqual(ids, ['a', 'b']);
assert.equal(meta.others[0].name, 'Yeni');
// A blank plan disappears when you leave it
({ ids, meta } = addPlan(ids, meta));
({ ids, meta } = openPlan(ids, meta, 'gezi-ilk'));
assert.equal(allPlans(ids, meta).length, 2);
({ ids, meta } = removePlan(ids, meta, 'gezi-ilk'));
assert.deepEqual(ids, ['c']);
({ ids, meta } = removePlan(ids, meta, meta.id));
assert.deepEqual(ids, []);
assert.equal(tripDayToday('2027-01-04', new Date('2027-01-05T23:30:00')), 2);
assert.equal(tripDayToday('', new Date()), null);
assert.equal(stopDay({ ids: ['a', 'b', 'c', 'd'], days: {} }, 'd'), 2);
console.log('Gezi planı testleri geçti.');
