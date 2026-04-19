import { describe, it, expect, beforeEach } from "vitest";
import {
  loadPreviewState,
  savePreviewState,
  clearStoredPreviewState,
  type PersistedPreviewState,
} from "./preview-persistence";

const sampleState: PersistedPreviewState = {
  artifacts: {
    cmpm_abc: {
      previewId: "cmpm_abc",
      state: "proposed",
      revision: 0,
    } as unknown as PersistedPreviewState["artifacts"][string],
  },
  activeId: "cmpm_abc",
};

describe("preview-persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips save → load under userKey + sessionId namespace", () => {
    savePreviewState("u@x.com", "sess_1", sampleState);
    expect(loadPreviewState("u@x.com", "sess_1")).toEqual(sampleState);
  });

  it("isolates by userKey — different users never see each other's state", () => {
    savePreviewState("a@x.com", "sess_shared", sampleState);
    expect(loadPreviewState("b@x.com", "sess_shared")).toBeNull();
  });

  it("isolates by sessionId — different sessions for same user", () => {
    savePreviewState("u@x.com", "sess_1", sampleState);
    expect(loadPreviewState("u@x.com", "sess_2")).toBeNull();
  });

  it("empty userKey maps to anonymous namespace (not fatal)", () => {
    savePreviewState("", "sess_anon", sampleState);
    expect(loadPreviewState("", "sess_anon")).toEqual(sampleState);
  });

  it("save removes the key when state is empty (no orphan after discard)", () => {
    savePreviewState("u@x.com", "sess_1", sampleState);
    savePreviewState("u@x.com", "sess_1", { artifacts: {}, activeId: null });
    expect(loadPreviewState("u@x.com", "sess_1")).toBeNull();
  });

  it("returns null for empty / unset sessionId (guards against writing junk keys)", () => {
    expect(loadPreviewState("u@x.com", "")).toBeNull();
    savePreviewState("u@x.com", "", sampleState);
    expect(localStorage.length).toBe(0);
  });

  it("load returns null when stored JSON is malformed", () => {
    localStorage.setItem("global_chat_preview:u@x.com:sess_1", "{not json");
    expect(loadPreviewState("u@x.com", "sess_1")).toBeNull();
  });

  it("load returns null when stored payload is missing .artifacts", () => {
    localStorage.setItem(
      "global_chat_preview:u@x.com:sess_1",
      JSON.stringify({ activeId: "cmpm_abc" }),
    );
    expect(loadPreviewState("u@x.com", "sess_1")).toBeNull();
  });

  it("clearStoredPreviewState removes only the target session's data", () => {
    savePreviewState("u@x.com", "sess_1", sampleState);
    savePreviewState("u@x.com", "sess_2", sampleState);
    clearStoredPreviewState("u@x.com", "sess_1");
    expect(loadPreviewState("u@x.com", "sess_1")).toBeNull();
    expect(loadPreviewState("u@x.com", "sess_2")).toEqual(sampleState);
  });
});
