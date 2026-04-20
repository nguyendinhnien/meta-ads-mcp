import { describe, it, expect } from "vitest";
import {
  humanizeFieldPath,
  entityOfPath,
  entityIndex,
  normalizeFieldPath,
  isCurrencyPath,
  formatCurrency,
} from "./field-labels";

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

  it("isCurrencyPath flags budget + bid_amount paths (flat + nested)", () => {
    expect(isCurrencyPath("campaigns[0].daily_budget")).toBe(true);
    expect(isCurrencyPath("adsets[2].daily_budget")).toBe(true);
    expect(isCurrencyPath("adsets[0].bid_amount")).toBe(true);
    // Nested shape — BE sometimes emits campaigns[0].adsets[0].daily_budget.
    expect(isCurrencyPath("campaigns[0].adsets[0].daily_budget")).toBe(true);
    expect(isCurrencyPath("campaigns[0].adsets[0].bid_amount")).toBe(true);
    expect(isCurrencyPath("campaigns[0].status")).toBe(false);
    expect(isCurrencyPath("ads[0].creative_ref")).toBe(false);
  });

  it("formatCurrency converts cents → $X (integer) or $X.YZ (fractional)", () => {
    expect(formatCurrency(5000)).toBe("$50");
    expect(formatCurrency(1234)).toBe("$12.34");
    expect(formatCurrency(0)).toBe("$0");
    expect(formatCurrency(100)).toBe("$1");
  });
});
