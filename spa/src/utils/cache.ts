// ---------- READ ----------

const readStorage = (storage: Storage, key: string, fallback: any) => {
  try {
    const raw = storage.getItem(key);

    if (raw === null) {
      return fallback;
    }

    const cached = JSON.parse(raw);

    if (Array.isArray(cached) || typeof cached === 'object' || typeof cached === 'string') {
      return cached;
    }
  } catch (_e) {
    // not JSON (e.g. "undefined" when undefined was cached)
  }

  return fallback;
};

// ---------- LOCAL STORAGE ----------

// http://crocodillon.com/blog/always-catch-localstorage-security-and-quota-exceeded-errors
const isStorageFull = (e: any) => {
  let quotaExceeded = false;
  if (e) {
    if (e.code) {
      switch (e.code) {
        case 22:
          quotaExceeded = true;
          break;
        case 1014:
          // Firefox
          if (e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
            quotaExceeded = true;
          }
          break;
        default:
        // nothing
      }
    } else if (e.number === -2147024882) {
      // Internet Explorer 8
      quotaExceeded = true;
    }
  }
  return quotaExceeded;
};

const isLocalStorageEnabled = (): boolean => {
  try {
    return localStorage !== undefined;
  } catch (_e) {
    return false;
  }
};

const getCache = (key: string, fallback: any = undefined) => (isLocalStorageEnabled()
  ? readStorage(localStorage, key, fallback) : fallback);

const setCache = (key: string, data: any, retry = true) => {
  if (!isLocalStorageEnabled()) {
    return;
  }

  localStorage.removeItem(key);

  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    if (retry) {
      if (isStorageFull(e)) {
        localStorage.clear();
        setCache(key, data, false);
      }
    }
  }
};

// ---------- SESSION STORAGE ----------

const isSessionStorageEnabled = (): boolean => {
  try {
    return sessionStorage !== undefined;
  } catch (_e) {
    return false;
  }
};

const getSessionCache = (key: string, fallback: any = undefined) => (isSessionStorageEnabled()
  ? readStorage(sessionStorage, key, fallback) : fallback);

const setSessionCache = (key: string, data: any, retry = true) => {
  if (!isSessionStorageEnabled()) {
    return;
  }

  sessionStorage.removeItem(key);

  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    if (retry) {
      if (isStorageFull(e)) {
        sessionStorage.clear();
        setSessionCache(key, data, false);
      }
    }
  }
};

// ---------- KEYS ----------

// deterministic string of request params (object keys sorted), part of the cache keys
const paramsKey = (params: unknown): string => String(JSON.stringify(
  params,
  (_key, value) => (value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
    : value)
));

export default {
  paramsKey,
  getCache,
  setCache,
  getSessionCache,
  setSessionCache
};
