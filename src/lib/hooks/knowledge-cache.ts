"use client";
import { useEffect, useReducer, useRef } from "react";

type CacheEntry<T> = {
  data: T[] | null;
  promise: Promise<void> | null;
  fetchedAt: number;
  error: string | null;
};

const TTL_MS = 60_000;
const cache = new Map<string, CacheEntry<unknown>>();
const subscribers = new Map<string, Set<() => void>>();

function fullKey(resource: string, userCode: string) {
  return `${userCode}::${resource}`;
}

function getEntry<T>(key: string): CacheEntry<T> | undefined {
  return cache.get(key) as CacheEntry<T> | undefined;
}

function setEntry<T>(key: string, entry: CacheEntry<T>) {
  cache.set(key, entry as CacheEntry<unknown>);
}

function notify(key: string) {
  subscribers.get(key)?.forEach((fn) => fn());
}

export function clearKnowledgeCache(userCode?: string) {
  if (!userCode) {
    cache.clear();
    subscribers.forEach((set) => set.forEach((fn) => fn()));
    return;
  }
  const prefix = `${userCode}::`;
  for (const k of Array.from(cache.keys())) {
    if (k.startsWith(prefix)) {
      cache.delete(k);
      notify(k);
    }
  }
}

export type FetcherResult<T> = { data?: T[]; error?: string };

export function useKnowledgeList<T>(
  resource: string,
  fetcher: () => Promise<FetcherResult<T>>,
  userCode: string | undefined,
): { data: T[] | null; isLoading: boolean; isError: boolean } {
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0);

  // Latest fetcher in a ref so the effect uses the current closure without
  // re-running when the parent re-creates the function on every render.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const key = userCode ? fullKey(resource, userCode) : null;

  useEffect(() => {
    if (!key) return;

    let set = subscribers.get(key);
    if (!set) {
      set = new Set();
      subscribers.set(key, set);
    }
    set.add(forceUpdate);

    const entry = getEntry<T>(key);
    const now = Date.now();
    const isStale =
      !entry || !entry.data || now - entry.fetchedAt > TTL_MS;

    if (!entry?.promise && isStale) {
      const promise = (async () => {
        try {
          const result = await fetcherRef.current();
          if (result.error) {
            setEntry<T>(key, {
              data: getEntry<T>(key)?.data ?? null,
              promise: null,
              fetchedAt: getEntry<T>(key)?.fetchedAt ?? 0,
              error: result.error,
            });
          } else {
            setEntry<T>(key, {
              data: result.data ?? [],
              promise: null,
              fetchedAt: Date.now(),
              error: null,
            });
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Fetch failed";
          setEntry<T>(key, {
            data: getEntry<T>(key)?.data ?? null,
            promise: null,
            fetchedAt: getEntry<T>(key)?.fetchedAt ?? 0,
            error: msg,
          });
        } finally {
          notify(key);
        }
      })();
      setEntry<T>(key, {
        data: entry?.data ?? null,
        promise,
        fetchedAt: entry?.fetchedAt ?? 0,
        error: null,
      });
    }

    return () => {
      const s = subscribers.get(key);
      s?.delete(forceUpdate);
      if (s && s.size === 0) subscribers.delete(key);
    };
  }, [key]);

  if (!key) {
    return { data: null, isLoading: false, isError: false };
  }
  const entry = getEntry<T>(key);
  return {
    data: entry?.data ?? null,
    isLoading: !!entry?.promise && !entry?.data,
    isError: !!entry?.error,
  };
}
