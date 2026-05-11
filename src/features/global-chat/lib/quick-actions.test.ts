import { describe, it, expect } from "vitest";
import { QUICK_ACTIONS, getQuickAction, type QuickActionId } from "./quick-actions";

describe("QUICK_ACTIONS", () => {
  it("exposes 4 entries (create/edit/duplicate/analyze)", () => {
    expect(QUICK_ACTIONS).toHaveLength(4);
    expect(QUICK_ACTIONS.map((a) => a.id)).toEqual([
      "create", "edit", "duplicate", "analyze",
    ]);
  });

  it("each entry has 3 popover options + agent + label/icon", () => {
    for (const action of QUICK_ACTIONS) {
      expect(action.id).toBeTruthy();
      expect(action.icon).toBeTruthy();
      expect(action.label).toBeTruthy();
      expect(action.agent).toBeTruthy();
      expect(action.options).toHaveLength(3);
      for (const option of action.options) {
        expect(option.length).toBeGreaterThan(0);
        // Bracket-free contract — no [foo] placeholders, options are
        // submit-ready prompts the user picks from.
        expect(option).not.toMatch(/\[/);
      }
    }
  });

  it("analyze entry has beta badge flag", () => {
    expect(QUICK_ACTIONS.find((a) => a.id === "analyze")?.betaBadge).toBe(true);
  });

  it("getQuickAction returns undefined for unknown id", () => {
    expect(getQuickAction("unknown" as QuickActionId)).toBeUndefined();
  });

  it("getQuickAction returns entry for known id", () => {
    expect(getQuickAction("create")?.label).toBe("Create campaign");
  });
});
