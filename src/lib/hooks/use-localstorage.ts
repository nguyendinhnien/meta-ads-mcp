"use client";

import { useState, useEffect, useCallback } from "react";

function useLocalStorage<T>(key: string, initialValue: T) {
	// State to store the current value
	const [storedValue, setStoredValue] = useState<T>(() => {
		try {
			// Get from local storage by key
			const item = window.localStorage.getItem(key);
			// Parse stored json or if none return initialValue
			return item ? JSON.parse(item) : initialValue;
		} catch {
			return initialValue;
		}
	});

	// Stable setter — uses functional update so it doesn't close over storedValue
	// and avoids re-creating the reference on every render (which would cause
	// consumers listing setValue in effect deps to loop).
	const setValue = useCallback((value: T | ((val: T) => T)) => {
		try {
      const quotaLimit = 5 * 1024 * 1024; // 5MB in bytes
      setStoredValue((prev) => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        const serializedValue = JSON.stringify(valueToStore);
        if (serializedValue.length > quotaLimit) {
          alert(
            `localStorage quota exceeded: attempted to store ${serializedValue.length} bytes (limit is ${quotaLimit} bytes)`,
          );
          return prev;
        }
        window.localStorage.setItem(key, serializedValue);
        return valueToStore;
      });
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
	}, [key]);

	// Effect to update local storage when key or value changes
	useEffect(() => {
		if (window) {
			window.localStorage.setItem(key, JSON.stringify(storedValue));
		}
	}, [key, storedValue]);

	return [storedValue, setValue] as const;
}

export default useLocalStorage;
