import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcut, isMacPlatform } from "./use-keyboard-shortcut";

describe("isMacPlatform", () => {
  it("returns true for mac userAgent", () => {
    expect(isMacPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)")).toBe(true);
  });
  it("returns false for Windows", () => {
    expect(isMacPlatform("Mozilla/5.0 (Windows NT 10.0)")).toBe(false);
  });
});

describe("useKeyboardShortcut", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)" });
  });
  afterEach(() => vi.unstubAllGlobals());

  function dispatchKey(opts: { key: string; metaKey?: boolean; ctrlKey?: boolean }) {
    window.dispatchEvent(new KeyboardEvent("keydown", opts));
  }

  it("fires handler on Cmd+K when meta=true", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler));
    dispatchKey({ key: "k", metaKey: true });
    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not fire when meta missing", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler));
    dispatchKey({ key: "k" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("respects enabled=false", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler, { enabled: false }));
    dispatchKey({ key: "k", metaKey: true });
    expect(handler).not.toHaveBeenCalled();
  });
});
