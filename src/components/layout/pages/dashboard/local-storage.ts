// dashboard/local-storage.ts
export function saveLS<T>(key: string, value: T) {
  try {
    const serialized = JSON.stringify(value, (k, v) => {
      // Handle Date objects by converting to ISO string
      if (v instanceof Date) return v.toISOString();
      return v;
    });
    localStorage.setItem(key, serialized);
  } catch (e) {
    console.error(`Failed to save ${key}:`, e);
  }
}

export function loadLS<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw, (k, v) => {
      // Try to detect ISO date strings and convert back to Date
      if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
        return new Date(v);
      }
      return v;
    });
  } catch (e) {
    console.error(`Failed to load ${key}:`, e);
    return null;
  }
}
