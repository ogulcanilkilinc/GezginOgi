// Saves the photos of a trip's stops on the device before leaving. The guide text is already cached by
// the service worker. Map tiles are deliberately not bulk-downloaded: OpenStreetMap's usage policy forbids it.
import { coverOf } from '../data/curatedPhotoResolver';
import { resolvePhotoSrc, isPrivatePhoto } from './account';

export const TRIP_PHOTO_CACHE = 'gezginogi-trip-v1';

export async function downloadTripPhotos(stops, onProgress) {
  if (!('caches' in window)) throw new Error('Bu tarayıcı çevrimdışı kaydetmeyi desteklemiyor.');
  const urls = new Set();
  stops.forEach((p) => {
    const cover = coverOf(p);
    if (cover) urls.add(cover);
    (p.userPhotos || []).forEach((u) => urls.add(u));
  });
  const list = [...urls];
  const cache = await caches.open(TRIP_PHOTO_CACHE);
  let done = 0;
  let failed = 0;
  for (const url of list) {
    try {
      if (isPrivatePhoto(url)) await resolvePhotoSrc(url); // stored in IndexedDB by itself
      else if (url.startsWith('http') && !(await cache.match(url))) {
        const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (!res.ok) throw new Error('photo');
        await cache.put(url, res);
      }
    } catch (e) {
      failed += 1;
    }
    done += 1;
    onProgress?.(done, list.length);
  }
  // Ask the browser not to evict the saved data when space runs low
  navigator.storage?.persist?.().catch(() => {});
  return { total: list.length, failed };
}
