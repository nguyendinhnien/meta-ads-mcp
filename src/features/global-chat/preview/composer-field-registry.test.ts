import { describe, it, expect } from "vitest";
import {
  COMPOSER_FIXED_OBJECTIVE,
  COMPOSER_OPTIMIZATION_GOALS,
  COMPOSER_STATUS,
} from "./composer-field-registry";

describe("composer-field-registry", () => {
  it("objective is fixed to OUTCOME_APP_PROMOTION (matches tool-mode hardcode)", () => {
    expect(COMPOSER_FIXED_OBJECTIVE).toBe("OUTCOME_APP_PROMOTION");
  });

  it("optimization goals include canonical FB values", () => {
    expect(COMPOSER_OPTIMIZATION_GOALS.map((o) => o.value)).toEqual(
      expect.arrayContaining(["APP_INSTALLS", "OFFSITE_CONVERSIONS", "VALUE"]),
    );
  });

  it("status is ACTIVE/PAUSED", () => {
    expect(COMPOSER_STATUS).toEqual(["ACTIVE", "PAUSED"]);
  });

  it("all optimization-goal options have non-empty label", () => {
    for (const o of COMPOSER_OPTIMIZATION_GOALS) {
      expect(o.label.length).toBeGreaterThan(0);
    }
  });
});
