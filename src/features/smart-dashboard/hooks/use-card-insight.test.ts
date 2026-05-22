import { describe, expect, it } from "vitest";

import { buildInsightCacheKey } from "./use-card-insight";

describe("use-card-insight helpers", () => {
  it("buildInsightCacheKey scopes cache by card instance", () => {
    expect(buildInsightCacheKey("card_1")).toBe("smart_dashboard_insight_card_1");
  });
});
