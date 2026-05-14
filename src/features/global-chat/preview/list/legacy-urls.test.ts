import { describe, it, expect } from "vitest";
import { buildLegacyUrl } from "./legacy-urls";

describe("buildLegacyUrl", () => {
  const base = { workspaceCode: "WS1", adAccountId: "ACT_123" };

  it("builds list URL", () => {
    const url = buildLegacyUrl("list", base);
    expect(url).toBe("/fb/campaigns?workspaceCode=WS1&adAccountId=ACT_123&view=list");
  });

  it("builds edit URL with campaignCode and action=edit", () => {
    const url = buildLegacyUrl("edit", { ...base, campaignCode: "cmp_001" });
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("campaignCode=cmp_001");
    expect(url).toContain("action=edit");
  });

  it("builds duplicate URL with action=copy", () => {
    const url = buildLegacyUrl("duplicate", { ...base, campaignCode: "cmp_002" });
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("campaignCode=cmp_002");
    expect(url).toContain("action=copy");
  });

  it("builds manage URL with campaignCode and no action param", () => {
    const url = buildLegacyUrl("manage", { ...base, campaignCode: "cmp_010" });
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("campaignCode=cmp_010");
    expect(url).toContain("workspaceCode=WS1");
    expect(url).toContain("adAccountId=ACT_123");
    expect(url).not.toContain("action=");
  });

  it("builds manage URL without campaignCode when missing", () => {
    const url = buildLegacyUrl("manage", base);
    expect(url).toContain("/fb/campaign-manage");
    expect(url).toContain("workspaceCode=WS1");
    expect(url).not.toContain("campaignCode");
    expect(url).not.toContain("action=");
  });

  it("builds campaign-creator URL", () => {
    const url = buildLegacyUrl("campaign-creator", base);
    expect(url).toBe("/fb/campaign-creator?workspaceCode=WS1&adAccountId=ACT_123");
  });

  it("builds adset-creator URL with campaign_ids when provided", () => {
    const url = buildLegacyUrl("adset-creator", { ...base, campaignCode: "cmp_003" });
    expect(url).toContain("/fb/adset-creator");
    expect(url).toContain("campaign_ids=cmp_003");
  });

  it("builds adset-creator URL without campaign_ids when campaignCode missing", () => {
    const url = buildLegacyUrl("adset-creator", base);
    expect(url).toContain("/fb/adset-creator");
    expect(url).not.toContain("campaign_ids");
  });

  it("builds ad-creator URL", () => {
    const url = buildLegacyUrl("ad-creator", base);
    expect(url).toBe("/fb/ad-creator?workspaceCode=WS1&adAccountId=ACT_123");
  });
});
