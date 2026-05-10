import "@testing-library/jest-dom";

// jsdom polyfills for Radix UI primitives (Tooltip uses ResizeObserver via useSize).
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

// cmdk's Command component calls `el.scrollIntoView` on the active item;
// jsdom doesn't implement it, so stub it on Element.prototype.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}

// jsdom 29 + vitest 4 don't expose Storage on window/globalThis. Provide an
// in-memory shim so tests using localStorage / sessionStorage work.
if (typeof globalThis.localStorage === "undefined") {
  class MemoryStorage implements Storage {
    private store = new Map<string, string>();
    get length() {
      return this.store.size;
    }
    clear() {
      this.store.clear();
    }
    getItem(key: string) {
      return this.store.has(key) ? (this.store.get(key) as string) : null;
    }
    key(index: number) {
      return Array.from(this.store.keys())[index] ?? null;
    }
    removeItem(key: string) {
      this.store.delete(key);
    }
    setItem(key: string, value: string) {
      this.store.set(key, String(value));
    }
  }
  const localStorageInstance = new MemoryStorage();
  const sessionStorageInstance = new MemoryStorage();
  Object.defineProperty(globalThis, "localStorage", {
    value: localStorageInstance,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    value: sessionStorageInstance,
    writable: true,
    configurable: true,
  });
  if (typeof window !== "undefined") {
    Object.defineProperty(window, "localStorage", {
      value: localStorageInstance,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(window, "sessionStorage", {
      value: sessionStorageInstance,
      writable: true,
      configurable: true,
    });
  }
}

if (typeof globalThis.DOMRect === "undefined") {
  // @ts-expect-error — minimal stub for tests that touch getBoundingClientRect rects
  globalThis.DOMRect = class DOMRect {
    x = 0;
    y = 0;
    width = 0;
    height = 0;
    top = 0;
    right = 0;
    bottom = 0;
    left = 0;
  };
}

export {};
