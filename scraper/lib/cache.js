"use strict";

import axios from 'axios';
import logger from './logger.js';

// 0 disables the cache.
// 5mn
const defaultTtl = 300;
// The cache only lives for the duration of a run, but a run can touch a few
// hundred pages, so keep the retained html bounded, in number and in size
// (some pages are more than 1MB).
const maxEntries = 1000;
const maxBytes = (parseInt(process.env.SCRAPER_HTTP_CACHE_MAX_MB, 10) || 100) * 1024 * 1024;

const entries = new Map();
let totalBytes = 0;

const getSize = (data) => {
  if (typeof data === 'string') {
    return data.length;
  }

  try {
    return JSON.stringify(data).length;
  } catch (e) {
    return 0;
  }
};

const remove = (key) => {
  const entry = entries.get(key);

  if (entry !== undefined) {
    totalBytes -= entry.size;
    entries.delete(key);
  }
};

// Kill switch, e.g. SCRAPER_HTTP_CACHE_TTL=0 to bypass the cache everywhere.
const getTtl = (ttl) => {
  const parsed = parseInt(ttl, 10);

  return Number.isNaN(parsed) ? ttl : parsed;
};

const sweep = () => {
  const now = Date.now();

  for (const [key, entry] of entries) {
    if (entry.expiresAt <= now) {
      remove(key);
    }
  }

  // a Map iterates in insertion order, so this drops the oldest entries first
  while (entries.size >= maxEntries || (entries.size > 0 && totalBytes > maxBytes)) {
    remove(entries.keys().next().value);
  }
};

/**
 * Fetches an url, optionally caching its body for `ttl` seconds.
 *
 * The promise is cached rather than the resolved body: concurrent callers then
 * await the same in-flight request instead of each firing their own, which is
 * where most of the duplication happens as radios are scraped in parallel.
 *
 * `options` are passed to axios (headers etc.), they are not part of the cache key.
 */
const fetchUrl = async (url, ttl = defaultTtl, options = {}) => {
  const seconds = getTtl(ttl);

  if (seconds <= 0) {
    const response = await axios.get(url, options);
    return response.data;
  }

  const cached = entries.get(url);

  if (cached !== undefined && cached.expiresAt > Date.now()) {
    logger.log('debug', `cache hit ${url}`);
    return cached.promise;
  }

  const entry = {
    promise: axios.get(url, options).then((response) => response.data),
    expiresAt: Date.now() + (seconds * 1000),
    size: 0
  };

  entry.promise
    .then((data) => {
      // the size is known once loaded
      if (entries.get(url) === entry) {
        entry.size = getSize(data);
        totalBytes += entry.size;
        sweep();
      }
    })
    // a failed request must not be pinned for the whole ttl
    .catch(() => {
      if (entries.get(url) === entry) {
        remove(url);
      }
    });

  sweep();
  entries.set(url, entry);

  return entry.promise;
};

const clear = () => {
  entries.clear();
  totalBytes = 0;
};

export default {
  fetchUrl,
  clear
};
