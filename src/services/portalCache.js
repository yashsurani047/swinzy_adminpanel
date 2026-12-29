import { apiFetch } from './api';

const CACHE_PREFIX = 'swinzy_portal_cache_v1_';

export const readPortalCache = (key) => {
  if (!key) return null;
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writePortalCache = (key, data) => {
  if (!key) return;
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
};

export const clearPortalCache = (key) => {
  try {
    if (key) {
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return;
    }
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors cleanly
  }
};

/**
 * Fetches all portal data slices in parallel so total load time equals the
 * slowest single endpoint instead of the sum of all endpoints. Updates each
 * React state slice immediately as it arrives and caches the snapshot locally
 * for instant renders on page refresh.
 */
export const loadPortalSlicesInParallel = async ({
  cacheKey,
  slices,
  onFirstDataReady,
  onAllFailed,
}) => {
  const nextCache = { ...(readPortalCache(cacheKey) || {}) };
  let notifiedFirst = false;

  const markReadyIfNeeded = () => {
    if (!notifiedFirst && onFirstDataReady) {
      notifiedFirst = true;
      onFirstDataReady();
    }
  };

  const results = await Promise.allSettled(
    slices.map(
      async ({
        key,
        endpoint,
        loader,
        onSuccess,
        extract = (d) => d?.data || [],
        priority = false,
      }) => {
        if (loader) {
          const value = await loader();
          onSuccess(value);
          nextCache[key] = value;
          if (priority) markReadyIfNeeded();
          return;
        }

        const res = await apiFetch(endpoint);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = await res.json();
        const extracted = extract(json);
        onSuccess(extracted);
        nextCache[key] = extracted;
        if (priority) markReadyIfNeeded();
      }
    )
  );

  markReadyIfNeeded();

  const allFailed = results.length > 0 && results.every((r) => r.status === 'rejected');
  if (allFailed && onAllFailed) {
    onAllFailed();
  } else {
    writePortalCache(cacheKey, nextCache);
  }
};
