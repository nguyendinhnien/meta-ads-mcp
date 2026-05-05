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
