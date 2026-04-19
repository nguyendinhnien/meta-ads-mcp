import { describe, it, expect } from "vitest";
import { humanizeFieldPath, entityOfPath, entityIndex, normalizeFieldPath } from "./field-labels";

describe("field-labels", () => {
  it("humanizeFieldPath maps known paths to friendly labels", () => {
    expect(humanizeFieldPath("campaigns[0].daily_budget")).toBe("Daily budget");
    expect(humanizeFieldPath("campaigns[0].status")).toBe("Status");
    expect(humanizeFieldPath("adsets[0].saved_audience_id")).toBe("Audience");
    expect(humanizeFieldPath("adsets[2].optimization_goal")).toBe("Optimization goal");
    expect(humanizeFieldPath("ads[0].creative_ref")).toBe("Creative pack");
    expect(humanizeFieldPath("ads[0].text_payload")).toBe("Ad copy");
  });

  it("humanizeFieldPath falls back to title-cased segment for unknown paths", () => {
    expect(humanizeFieldPath("ads[0].some_new_field")).toBe("Some New Field");
    expect(humanizeFieldPath("campaigns[0].promoted_object")).toBe("Promoted Object");
  });

  it("normalizeFieldPath strips numeric indexes", () => {
    expect(normalizeFieldPath("campaigns[0].adsets[1].status")).toBe("campaigns[*].adsets[*].status");
    expect(normalizeFieldPath("campaigns[5].daily_budget")).toBe("campaigns[*].daily_budget");
  });

  it("entityOfPath classifies the path prefix", () => {
    expect(entityOfPath("campaigns[0].x")).toBe("campaigns");
    expect(entityOfPath("adsets[0].x")).toBe("adsets");
    expect(entityOfPath("ads[0].x")).toBe("ads");
    expect(entityOfPath("misc.other")).toBe("other");
  });

  it("entityIndex pulls the first bracketed index", () => {
    expect(entityIndex("campaigns[0].daily_budget")).toBe(0);
    expect(entityIndex("adsets[3].status")).toBe(3);
    expect(entityIndex("misc.other")).toBeNull();
  });
});
