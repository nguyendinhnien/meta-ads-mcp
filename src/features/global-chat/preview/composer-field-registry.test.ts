import { describe, it, expect } from "vitest";
import { COMPOSER_OBJECTIVES, COMPOSER_OPTIMIZATION_GOALS, COMPOSER_STATUS } from "./composer-field-registry";

describe("composer-field-registry", () => {
  it("objectives include FB-mapped values", () => {
    expect(COMPOSER_OBJECTIVES.map((o) => o.value)).toContain("OUTCOME_APP_PROMOTION");
    expect(COMPOSER_OBJECTIVES.map((o) => o.value)).toContain("APP_INSTALLS");
  });

  it("optimization goals include canonical FB values", () => {
    expect(COMPOSER_OPTIMIZATION_GOALS.map((o) => o.value)).toEqual(
      expect.arrayContaining(["APP_INSTALLS", "OFFSITE_CONVERSIONS", "VALUE"]),
    );
  });

  it("status is ACTIVE/PAUSED", () => {
    expect(COMPOSER_STATUS).toEqual(["ACTIVE", "PAUSED"]);
  });

  it("all objective options have non-empty label", () => {
    for (const o of COMPOSER_OBJECTIVES) {
      expect(o.label.length).toBeGreaterThan(0);
    }
  });
});
