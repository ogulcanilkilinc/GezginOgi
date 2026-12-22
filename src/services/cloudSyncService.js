// src/services/cloudSyncService.js
// Secure, row-level Cloud Synchronization Service for GezginOgi.
// Syncs only for a signed-in account (Supabase Auth); row level security limits each user to own rows.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseConfig';

const AUTH_SESSION_KEY = 'kesif_atlasim_auth_session';

// Signed-in account (e-mail link or Google): the guide's own Supabase project, per-user tables
export function getAccountSession() {
  const s = getAuthSession();
  return s && s.access_token && s.user && s.user.id ? s : null;
}

// The removed shared-passphrase mode kept its passphrase on the device: drop it
try {
  localStorage.removeItem('kesif_atlasim_cloud_config');
  localStorage.removeItem('kesif_atlasim_admin_pass');
} catch (e) {}

export function getCloudConfig() {
  if (!getAccountSession()) return null;
  return { supabaseUrl: SUPABASE_URL, supabaseKey: SUPABASE_ANON_KEY };
}

// Photos still held only on this device (taken before signing in) are never sent as table data;
// they are uploaded to the private photo folder first (see AccountModal)
const isDeviceOnlyPhoto = (src) => typeof src === 'string' && src.startsWith('data:');
const TABLES = { state: 'gz_place_state', custom: 'gz_custom_places', doc: 'gz_documents' };
const owner = () => ({ user_id: getAccountSession().user.id });

let refreshing = null;
// A valid access token: renewed shortly before it expires. Offline keeps the old session for later.
export async function ensureSession() {
  const s = getAccountSession();
  if (!s) return null;
  if (s.expires_at && s.expires_at - Math.floor(Date.now() / 1000) > 60) return s;
  if (!s.refresh_token) return s;
  if (!refreshing) {
    refreshing = fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok && data.access_token) {
          const next = { ...s, ...data, expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600) };
          saveAuthSession(next);
          return next;
        }
        if (res.status === 400 || res.status === 401) localStorage.removeItem(AUTH_SESSION_KEY);
        return null;
      })
      .catch(() => s)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export function getAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function saveAuthSession(session) {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  } catch (e) {
    console.error('Auth session kaydetme hatası:', e);
  }
}

/**
 * Supabase Auth: Sign in with Email and Password
 */
export async function signInWithEmail(supabaseUrl, supabaseKey, email, password) {
  const baseUrl = supabaseUrl.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error_description || data.msg || data.message || 'Giriş başarısız.');
  }

  saveAuthSession(data);
  return data;
}

/**
 * Supabase Auth: Send Magic Link / OTP to email
 */
export async function sendMagicLink(supabaseUrl, supabaseKey, email) {
  const baseUrl = supabaseUrl.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/auth/v1/otp`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email })
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error_description || data.msg || data.message || 'Sihirli bağlantı gönderilemedi.');
  }

  return true;
}

/**
 * Build request headers with session token or private pass
 */
function buildHeaders(config) {
  const token = getAuthSession()?.access_token || config.supabaseKey;
  return {
    'apikey': config.supabaseKey,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
  };
}

export function isCustomPlace(p) {
  return !!(p.isCustom || p.id.startsWith('custom_') || p.id.startsWith('custom-') || p.id.startsWith('user_'));
}

// The user-editable part of a place, as stored in user_place_state.
// Note: p.rating is the guide's rating, never the user's.
function toStateRow(p) {
  return {
    place_id: p.id,
    visited: !!p.visited,
    visited_date: p.visitedDate || '',
    favorite: !!p.favorite,
    user_rating: p.userRating || 0,
    user_notes: p.userNotes || '',
    user_photos: p.userPhotos || [],
    checklist: p.checklist || [],
    updated_at: new Date().toISOString()
  };
}

// Comparable signature of a place's user state (and full data for custom places).
export function userStateSignature(p) {
  const state = toStateRow(p);
  delete state.updated_at;
  return JSON.stringify(isCustomPlace(p) ? [state, p] : state);
}

const quoteIds = (ids) => `(${ids.map((id) => `"${String(id).replace(/"/g, '')}"`).join(',')})`;

/**
 * Pushes exactly the given changed places (including cleared states such as
 * "not visited anymore" or "all photos removed") and deletes removed custom places.
 */
export async function pushChanges(changedPlaces, deletedIds, config) {
  await ensureSession();
  const baseUrl = config.supabaseUrl.replace(/\/$/, '');
  const headers = buildHeaders(config);
  const own = owner();

  const send = async (url, method, body) => {
    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw new Error(`Bulut eşleme hatası (${res.status}): ${await res.text()}`);
  };

  if (changedPlaces.length > 0) {
    await send(`${baseUrl}/rest/v1/${TABLES.state}`, 'POST', changedPlaces.map((p) => {
      const row = { ...own, ...toStateRow(p) };
      row.user_photos = row.user_photos.filter((x) => !isDeviceOnlyPhoto(x));
      return row;
    }));
    const custom = changedPlaces.filter(isCustomPlace);
    if (custom.length > 0) {
      const now = new Date().toISOString();
      await send(
        `${baseUrl}/rest/v1/${TABLES.custom}`,
        'POST',
        custom.map((p) => ({ ...own, id: p.id, data: p, updated_at: now }))
      );
    }
  }

  if (deletedIds.length > 0) {
    await send(`${baseUrl}/rest/v1/${TABLES.state}?place_id=in.${encodeURIComponent(quoteIds(deletedIds))}`, 'DELETE');
    await send(`${baseUrl}/rest/v1/${TABLES.custom}?id=in.${encodeURIComponent(quoteIds(deletedIds))}`, 'DELETE');
  }
}

/**
 * One JSON document per id in user_documents (e.g. 'trip').
 * Returns { data, updatedAt } or null when the cloud has no such document.
 */
export async function fetchCloudDocument(id, config) {
  await ensureSession();
  const baseUrl = config.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/rest/v1/${TABLES.doc}?id=eq.${encodeURIComponent(id)}&select=data,updated_at`, {
    headers: buildHeaders(config)
  });
  if (!res.ok) throw new Error(`Bulut belge hatası (${res.status}): ${await res.text()}`);
  const rows = await res.json();
  return rows.length > 0 ? { data: rows[0].data, updatedAt: Date.parse(rows[0].updated_at) } : null;
}

export async function pushCloudDocument(id, data, updatedAt, config) {
  await ensureSession();
  const baseUrl = config.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/rest/v1/${TABLES.doc}`, {
    method: 'POST',
    headers: buildHeaders(config),
    body: JSON.stringify([{ ...owner(), id, data, updated_at: new Date(updatedAt).toISOString() }])
  });
  if (!res.ok) throw new Error(`Bulut belge hatası (${res.status}): ${await res.text()}`);
}

/**
 * Pulls row-level changes from Supabase and merges them safely.
 */
export async function pullPlacesFromCloud(localPlaces, config, keepLocalIds = new Set()) {
  if (!config || !config.supabaseUrl || !config.supabaseKey) {
    throw new Error('Supabase URL ve Anon Key tanımlı değil.');
  }

  await ensureSession();
  const baseUrl = config.supabaseUrl.replace(/\/$/, '');
  const headers = buildHeaders(config);

  const resState = await fetch(`${baseUrl}/rest/v1/${TABLES.state}?select=*`, {
    method: 'GET',
    headers
  });

  if (!resState.ok) {
    const err = await resState.text();
    throw new Error(`Buluttan çekme hatası (${resState.status}): ${err}`);
  }

  const cloudStates = await resState.json();

  let cloudCustom = [];
  try {
    const resCustom = await fetch(`${baseUrl}/rest/v1/${TABLES.custom}?select=*`, {
      method: 'GET',
      headers
    });
    if (resCustom.ok) {
      cloudCustom = await resCustom.json();
    }
  } catch (e) {}

  const stateMap = new Map();
  if (Array.isArray(cloudStates)) {
    cloudStates.forEach((st) => {
      stateMap.set(st.place_id, st);
    });
  }

  // The cloud row is the truth for every place, including cleared values
  // (unvisited, empty notes, all photos removed) — except places with local
  // changes that have not been pushed yet (keepLocalIds).
  const customMap = new Map((Array.isArray(cloudCustom) ? cloudCustom : []).filter((c) => c.data).map((c) => [c.id, c]));
  const mergedPlaces = localPlaces.map((local) => {
    if (keepLocalIds.has(local.id)) return local;
    // A custom place edited on another device: take the cloud's copy
    const cloudCustomRow = customMap.get(local.id);
    const pl = cloudCustomRow ? { ...cloudCustomRow.data, id: local.id, isCustom: true } : local;
    const cState = stateMap.get(pl.id);
    if (!cState) return pl;

    return {
      ...pl,
      visited: !!cState.visited,
      visitedDate: cState.visited_date || '',
      favorite: !!cState.favorite,
      userRating: cState.user_rating || 0,
      userNotes: cState.user_notes || '',
      userPhotos: [
        ...(Array.isArray(cState.user_photos) ? cState.user_photos : []),
        ...(pl.userPhotos || []).filter(isDeviceOnlyPhoto)
      ],
      checklist: Array.isArray(cState.checklist) ? cState.checklist : []
    };
  });

  if (Array.isArray(cloudCustom) && cloudCustom.length > 0) {
    const existingIds = new Set(mergedPlaces.map((p) => p.id));
    cloudCustom.forEach((c) => {
      if (c.data && !existingIds.has(c.id) && !keepLocalIds.has(c.id)) {
        mergedPlaces.push({
          ...c.data,
          id: c.id,
          isCustom: true
        });
        existingIds.add(c.id);
      }
    });
  }

  return {
    success: true,
    places: mergedPlaces,
    statesCount: cloudStates.length,
    customCount: cloudCustom.length,
    cloudIds: new Set([...stateMap.keys(), ...customMap.keys()])
  };
}

export function isCloudConfigured(config = getCloudConfig()) {
  return !!(config && config.supabaseUrl && config.supabaseKey);
}
