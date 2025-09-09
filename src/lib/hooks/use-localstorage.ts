"use client";

import { useState, useEffect } from "react";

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

	// Function to set the value in both state and local storage
	const setValue = (value: T | ((val: T) => T)) => {
		try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      const serializedValue = JSON.stringify(valueToStore);

      // Check if the value exceeds localStorage quota (approx 5MB per domain)
      const quotaLimit = 5 * 1024 * 1024; // 5MB in bytes
      if (serializedValue.length > quotaLimit) {
        alert(
          `localStorage quota exceeded: attempted to store ${serializedValue.length} bytes (limit is ${quotaLimit} bytes)`,
        );
        return;
      }

      setStoredValue(valueToStore);
      window.localStorage.setItem(key, serializedValue);
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
	};

	// Effect to update local storage when key or value changes
	useEffect(() => {
		if (window) {
			window.localStorage.setItem(key, JSON.stringify(storedValue));
		}
	}, [key, storedValue]);

	return [storedValue, setValue] as const;
}

export default useLocalStorage;
