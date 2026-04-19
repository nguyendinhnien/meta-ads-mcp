import { describe, it, expect } from "vitest";
import { summaryLabel } from "./clarification-value";

describe("summaryLabel", () => {
  it("choice with one picked option returns that label", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["opt_a"] },
        [{ id: "opt_a", label: "Option A" }, { id: "opt_b", label: "Option B" }],
      ),
    ).toBe("Option A");
  });

  it("choice with ≤3 picked options joins with ' · '", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a", "b", "c"] },
        [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
          { id: "c", label: "Gamma" },
        ],
      ),
    ).toBe("Alpha · Beta · Gamma");
  });

  it("choice with >3 picked shows first 2 + count of remaining", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a", "b", "c", "d"] },
        [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
          { id: "c", label: "Gamma" },
          { id: "d", label: "Delta" },
        ],
      ),
    ).toBe("Alpha · Beta · +2 more");
  });

  it("choice with only custom text echoes the custom string", () => {
    expect(
      summaryLabel({ kind: "choice", choice_ids: [], custom: "Something else" }, []),
    ).toBe("Something else");
  });

  it("choice with custom + pick shows label + '(also: custom)'", () => {
    expect(
      summaryLabel(
        { kind: "choice", choice_ids: ["a"], custom: "And more" },
        [{ id: "a", label: "Alpha" }],
      ),
    ).toBe("Alpha · And more");
  });

  it("asset_picker summarizes count", () => {
    expect(
      summaryLabel({ kind: "asset_picker", asset_codes: ["a1", "a2", "a3"] }, []),
    ).toBe("Chọn 3 creatives");
  });

  it("asset_picker with 1 asset says 'Chọn 1 creative'", () => {
    expect(
      summaryLabel({ kind: "asset_picker", asset_codes: ["a1"] }, []),
    ).toBe("Chọn 1 creative");
  });

  it("number_suggest returns '$X/day'", () => {
    expect(summaryLabel({ kind: "number_suggest", amount: 50 }, [])).toBe("$50/day");
  });

  it("choice with unknown id falls back to id text", () => {
    expect(
      summaryLabel({ kind: "choice", choice_ids: ["unknown"] }, []),
    ).toBe("unknown");
  });

  it("batch joins nested summaries with ' · '", () => {
    expect(
      summaryLabel({
        kind: "batch",
        answers: [
          { question_id: "q1", value: { kind: "choice", choice_ids: ["android"] } },
          { question_id: "q2", value: { kind: "number_suggest", amount: 50 } },
        ],
      }, [
        { id: "android", label: "android" }
      ]),
    ).toBe("android · $50/day");
  });

  it("batch with single answer still joins (single-item fallback)", () => {
    expect(
      summaryLabel({
        kind: "batch",
        answers: [
          { question_id: "q1", value: { kind: "choice", choice_ids: ["ios"] } },
        ],
      }, [
        { id: "ios", label: "ios" }
      ]),
    ).toBe("ios");
  });
});
