import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import useLocalStorage from "./use-localstorage";

function makeQuotaError(): Error {
  const err = new Error("Quota exceeded");
  err.name = "QuotaExceededError";
  return err;
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("useLocalStorage — happy path", () => {
  it("returns initialValue when key absent", () => {
    const { result } = renderHook(() => useLocalStorage("k_absent", { foo: 1 }));
    expect(result.current[0]).toEqual({ foo: 1 });
  });

  it("hydrates from localStorage when key present", () => {
    localStorage.setItem("k_hydrate", JSON.stringify({ foo: 42 }));
    const { result } = renderHook(() => useLocalStorage("k_hydrate", { foo: 0 }));
    expect(result.current[0]).toEqual({ foo: 42 });
  });

  it("setValue persists to localStorage", () => {
    const { result } = renderHook(() => useLocalStorage<{ foo: number }>("k_persist", { foo: 1 }));
    act(() => result.current[1]({ foo: 99 }));
    expect(result.current[0]).toEqual({ foo: 99 });
    expect(JSON.parse(localStorage.getItem("k_persist") || "null")).toEqual({ foo: 99 });
  });

  it("setValue supports functional updater", () => {
    const { result } = renderHook(() => useLocalStorage<{ n: number }>("k_fn", { n: 1 }));
    act(() => result.current[1]((prev) => ({ n: prev.n + 1 })));
    expect(result.current[0]).toEqual({ n: 2 });
  });
});

describe("useLocalStorage — quota handling", () => {
  it("does NOT throw when setItem throws QuotaExceededError", () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw makeQuotaError();
    });
    const { result } = renderHook(() => useLocalStorage<{ big: string }>("k_quota", { big: "" }));
    expect(() => {
      act(() => result.current[1]({ big: "x".repeat(1000) }));
    }).not.toThrow();
    // in-memory state still reflects the write
    expect(result.current[0]).toEqual({ big: "x".repeat(1000) });
  });

  it("evicts oldest unpinned chat session on quota error and retries", () => {
    // Real backing store (without spy) so eviction + retry actually write
    const memory: Record<string, string> = {};
    const setItemSpy = vi.spyOn(window.localStorage, "setItem");
    const removeItemSpy = vi.spyOn(window.localStorage, "removeItem");
    const getItemSpy = vi.spyOn(window.localStorage, "getItem");
    const keySpy = vi.spyOn(window.localStorage, "key");
    Object.defineProperty(window.localStorage, "length", {
      configurable: true,
      get: () => Object.keys(memory).length,
    });
    getItemSpy.mockImplementation((k: string) => (k in memory ? memory[k] : null));
    keySpy.mockImplementation((i: number) => Object.keys(memory)[i] ?? null);
    removeItemSpy.mockImplementation((k: string) => { delete memory[k]; });

    // Seed: 2 chat sessions (one old, one new) + index
    memory["global_chat_session:u1:s_old"] = JSON.stringify([{ ts: 1 }]);
    memory["global_chat_session:u1:s_new"] = JSON.stringify([{ ts: 2 }]);
    memory["global_chat_preview:u1:s_old"] = JSON.stringify({ artifacts: {} });
    memory["global_chat_sessions_index:u1"] = JSON.stringify([
      { id: "s_old", updatedAt: 100 },
      { id: "s_new", updatedAt: 200 },
    ]);

    let quotaThrows = 1;
    setItemSpy.mockImplementation((k: string, v: string) => {
      if (k === "the_creator_keys" && quotaThrows > 0) {
        quotaThrows -= 1;
        throw makeQuotaError();
      }
      memory[k] = v;
    });

    const { result } = renderHook(() =>
      useLocalStorage<{ data: string }>("the_creator_keys", { data: "" }),
    );

    act(() => result.current[1]({ data: "payload" }));

    expect(result.current[0]).toEqual({ data: "payload" });
    expect(memory["the_creator_keys"]).toBe(JSON.stringify({ data: "payload" }));
    // oldest session + its preview evicted, newer kept
    expect(memory["global_chat_session:u1:s_old"]).toBeUndefined();
    expect(memory["global_chat_preview:u1:s_old"]).toBeUndefined();
    expect(memory["global_chat_session:u1:s_new"]).toBeDefined();
  });

  it("does NOT evict pinned sessions", () => {
    const memory: Record<string, string> = {};
    const setItemSpy = vi.spyOn(window.localStorage, "setItem");
    const removeItemSpy = vi.spyOn(window.localStorage, "removeItem");
    const getItemSpy = vi.spyOn(window.localStorage, "getItem");
    const keySpy = vi.spyOn(window.localStorage, "key");
    Object.defineProperty(window.localStorage, "length", {
      configurable: true,
      get: () => Object.keys(memory).length,
    });
    getItemSpy.mockImplementation((k: string) => (k in memory ? memory[k] : null));
    keySpy.mockImplementation((i: number) => Object.keys(memory)[i] ?? null);
    removeItemSpy.mockImplementation((k: string) => { delete memory[k]; });

    memory["global_chat_session:u1:s_pinned"] = JSON.stringify([{ ts: 1 }]);
    memory["global_chat_sessions_index:u1"] = JSON.stringify([
      { id: "s_pinned", updatedAt: 100, isPinned: true },
    ]);

    setItemSpy.mockImplementation((k: string, v: string) => {
      if (k === "the_creator_keys") throw makeQuotaError();
      memory[k] = v;
    });

    const { result } = renderHook(() =>
      useLocalStorage<{ data: string }>("the_creator_keys", { data: "" }),
    );
    act(() => result.current[1]({ data: "payload" }));

    // Pinned session preserved even though quota persists
    expect(memory["global_chat_session:u1:s_pinned"]).toBeDefined();
    // In-memory state still tracks the write
    expect(result.current[0]).toEqual({ data: "payload" });
  });
});
