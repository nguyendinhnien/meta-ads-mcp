import { describe, expect, it } from "vitest";
import { firstNonBlank } from "./query-context";

describe("firstNonBlank", () => {
  it("skips null, undefined, and blank query values", () => {
    expect(firstNonBlank("", "  ", null, undefined, "workspace_default")).toBe("workspace_default");
  });

  it("keeps the first non-blank value", () => {
    expect(firstNonBlank("ad_1", "ad_2")).toBe("ad_1");
  });
});
