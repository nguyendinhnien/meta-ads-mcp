import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  loadComposerAssets,
  saveComposerAssets,
  clearComposerAssets,
  type PersistedComposerAssets,
} from "./composer-asset-storage";
import type { AssetConfig } from "@/lib/types";

const KEY = "u@x.com:sess_42";

const SAMPLE_ASSET: AssetConfig = {
  assetCode: "ASSET_A",
  // Other AssetConfig fields are optional / loose; we only need the shape
  // to round-trip through JSON.
} as unknown as AssetConfig;

const SAMPLE: PersistedComposerAssets = {
  sharedAssets: [SAMPLE_ASSET],
  assetsBySlot: { "0_0__group_1": [SAMPLE_ASSET] },
};

// jsdom under Node 26 doesn't surface localStorage as a global, so install
// an in-memory shim before each test (the production code reads via the
// global, which jsdom forwards on real browsers / older Node).
function installFakeLocalStorage() {
  const store = new Map<string, string>();
  const fake = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  vi.stubGlobal("localStorage", fake);
}

beforeEach(() => {
  installFakeLocalStorage();
});

describe("composer-asset-storage", () => {
  it("round-trips via load + save", () => {
    saveComposerAssets(KEY, SAMPLE);
    expect(loadComposerAssets(KEY)).toEqual(SAMPLE);
  });

  it("returns null when nothing has been saved", () => {
    expect(loadComposerAssets(KEY)).toBeNull();
  });

  it("returns null and skips writes when persistenceKey is undefined", () => {
    saveComposerAssets(undefined, SAMPLE);
    expect(loadComposerAssets(undefined)).toBeNull();
    // Must not pollute global localStorage either.
    expect(localStorage.length).toBe(0);
  });

  it("removes the entry when saving an empty payload", () => {
    saveComposerAssets(KEY, SAMPLE);
    expect(loadComposerAssets(KEY)).not.toBeNull();
    saveComposerAssets(KEY, { sharedAssets: [], assetsBySlot: {} });
    expect(loadComposerAssets(KEY)).toBeNull();
  });

  it("clearComposerAssets drops the stored entry", () => {
    saveComposerAssets(KEY, SAMPLE);
    clearComposerAssets(KEY);
    expect(loadComposerAssets(KEY)).toBeNull();
  });

  it("returns null when the stored payload is corrupt JSON", () => {
    localStorage.setItem("global_chat_composer_assets:" + KEY, "{not_json");
    expect(loadComposerAssets(KEY)).toBeNull();
  });

  it("returns null when the stored payload is missing required keys", () => {
    localStorage.setItem(
      "global_chat_composer_assets:" + KEY,
      JSON.stringify({ sharedAssets: "oops" }),
    );
    expect(loadComposerAssets(KEY)).toBeNull();
  });

  it("swallows quota-exceeded errors instead of throwing", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("quota", "QuotaExceededError");
      },
      removeItem: () => undefined,
      clear: () => undefined,
      key: () => null,
      get length() {
        return 0;
      },
    });
    expect(() => saveComposerAssets(KEY, SAMPLE)).not.toThrow();
  });
});
