"use client";

import { useCallback, useEffect, useState } from "react";

type SessionMeta = { id: string; updatedAt?: number; isPinned?: boolean };

const CHAT_INDEX_PREFIX = "global_chat_sessions_index:";
const CHAT_SESSION_PREFIX = "global_chat_session:";
const CHAT_PREVIEW_PREFIX = "global_chat_preview:";
// Drop one oldest unpinned chat entry per quota error, matching
// chat-storage.ts:saveIndex. If a single eviction isn't enough, the next
// write attempt will trigger another round (or we fall through to the
// in-memory-only path with a console warning).
const EVICTION_BATCH = 1;

function isQuotaError(err: unknown): boolean {
	if (!(err instanceof Error)) return false;
	return (
		err.name === "QuotaExceededError" ||
		err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
		err.message.toLowerCase().includes("quota")
	);
}

// Free space by removing the N oldest unpinned chat session/preview entries
// across all users. Mirrors the eviction policy in
// `features/global-chat/lib/chat-storage.ts` so consumers competing for the
// shared localStorage quota (e.g. KeysProvider) drop the same low-value
// entries chat-storage itself would drop.
function evictOldestChatStorage(maxCount: number, excludeKey: string): number {
	const victims: Array<{ userKey: string; id: string; updatedAt: number }> = [];
	for (let i = 0; i < window.localStorage.length; i++) {
		const k = window.localStorage.key(i);
		if (!k || !k.startsWith(CHAT_INDEX_PREFIX)) continue;
		const userKey = k.slice(CHAT_INDEX_PREFIX.length);
		try {
			const raw = window.localStorage.getItem(k) ?? "[]";
			const arr = JSON.parse(raw) as SessionMeta[];
			if (!Array.isArray(arr)) continue;
			for (const s of arr) {
				if (s?.isPinned) continue;
				victims.push({ userKey, id: s.id, updatedAt: s.updatedAt ?? 0 });
			}
		} catch {}
	}
	victims.sort((a, b) => a.updatedAt - b.updatedAt);
	let removed = 0;
	for (const v of victims) {
		if (removed >= maxCount) break;
		const sessionKey = `${CHAT_SESSION_PREFIX}${v.userKey}:${v.id}`;
		const previewKey = `${CHAT_PREVIEW_PREFIX}${v.userKey}:${v.id}`;
		if (sessionKey === excludeKey || previewKey === excludeKey) continue;
		try {
			window.localStorage.removeItem(sessionKey);
			window.localStorage.removeItem(previewKey);
			removed += 1;
		} catch {}
	}
	return removed;
}

function persistWithEviction(key: string, value: string): void {
	try {
		window.localStorage.setItem(key, value);
		return;
	} catch (err) {
		if (!isQuotaError(err)) {
			console.warn(`useLocalStorage: setItem failed for "${key}":`, err);
			return;
		}
	}
	const evicted = evictOldestChatStorage(EVICTION_BATCH, key);
	try {
		window.localStorage.setItem(key, value);
	} catch (err) {
		console.warn(
			`useLocalStorage: quota still exceeded after evicting ${evicted} chat entries for "${key}":`,
			err,
		);
	}
}

function useLocalStorage<T>(key: string, initialValue: T) {
	const [storedValue, setStoredValue] = useState<T>(() => {
		try {
			const item = window.localStorage.getItem(key);
			return item ? JSON.parse(item) : initialValue;
		} catch {
			return initialValue;
		}
	});

	const setValue = useCallback((value: T | ((val: T) => T)) => {
		setStoredValue((prev) => (value instanceof Function ? value(prev) : value));
	}, []);

	useEffect(() => {
		if (typeof window === "undefined") return;
		persistWithEviction(key, JSON.stringify(storedValue));
	}, [key, storedValue]);

	return [storedValue, setValue] as const;
}

export default useLocalStorage;
