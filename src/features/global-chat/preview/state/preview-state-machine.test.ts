import { describe, it, expect } from "vitest";
import { transition, canTransition } from "./preview-state-machine";

describe("preview-state-machine", () => {
  it("proposed + field_edit → editing", () => {
    expect(transition("proposed", { type: "field_edit" })).toBe("editing");
  });

  it("editing + validate_pass → validated", () => {
    expect(transition("editing", { type: "validate_pass" })).toBe("validated");
  });

  it("editing + validate_fail → editing (self)", () => {
    expect(transition("editing", { type: "validate_fail" })).toBe("editing");
  });

  it("editing + reset_all → proposed", () => {
    expect(transition("editing", { type: "reset_all" })).toBe("proposed");
  });

  it("validated + field_edit → editing", () => {
    expect(transition("validated", { type: "field_edit" })).toBe("editing");
  });

  it("validated + submit_ok → locked", () => {
    expect(transition("validated", { type: "submit_ok" })).toBe("locked");
  });

  it("validated + submit_superseded → validated (self, error shown)", () => {
    expect(transition("validated", { type: "submit_superseded" })).toBe("validated");
  });

  it("locked is terminal — any event returns locked", () => {
    expect(transition("locked", { type: "field_edit" })).toBe("locked");
    expect(transition("locked", { type: "submit_ok" })).toBe("locked");
  });

  it("canTransition blocks invalid paths", () => {
    expect(canTransition("proposed", { type: "submit_ok" })).toBe(false);
    expect(canTransition("proposed", { type: "field_edit" })).toBe(true);
  });

  it("canTransition allows valid paths", () => {
    expect(canTransition("editing", { type: "validate_pass" })).toBe(true);
    expect(canTransition("editing", { type: "submit_ok" })).toBe(false);
  });
});
