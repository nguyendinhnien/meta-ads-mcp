import { describe, expect, it } from "vitest";

import { buildInsightPrompt, reduceInsightEvent } from "./use-card-insight";

describe("use-card-insight helpers", () => {
  it("buildInsightPrompt includes context and top 10 rows for roas preset", () => {
    const rows = Array.from({ length: 11 }, (_, index) => ({
      id: `cmp_${index + 1}`,
      name: `Campaign ${index + 1}`,
      status: index % 2 === 0 ? "active" : "paused",
      spend_roas: 100 + index,
      cpd: 2 + index / 10,
      roas_1: index / 10,
      roas_3: index / 5,
      roas_7: index / 3,
      cv_7: 0.5 + index / 20,
    }));

    const prompt = buildInsightPrompt({
      filters: { game: "game_a", geo: "US", platform: "ios", channel: "" } as any,
      dateRange: {
        from: new Date("2026-05-01T00:00:00.000Z"),
        to: new Date("2026-05-12T00:00:00.000Z"),
      },
      viewType: "campaign",
      metricPreset: "roas",
      rows: rows as any,
      topN: 10,
    });

    expect(prompt).toContain("Scope: cross-workspace scan");
    expect(prompt).not.toContain("Workspace:");
    expect(prompt).not.toContain("AdAccount:");
    expect(prompt).toContain("Filters: game=game_a, geo=US, platform=ios");
    expect(prompt).toContain("Date range: 2026-05-01 to 2026-05-12");
    expect(prompt).toContain("1. Campaign 1");
    expect(prompt).toContain("10. Campaign 10");
    expect(prompt).not.toContain("11. Campaign 11");
    expect(prompt).toContain("spend=100 | cpd=2 | roas1=0");
  });

  it("buildInsightPrompt uses cpi metrics when preset is cpi", () => {
    const prompt = buildInsightPrompt({
      filters: { game: "", geo: "", platform: "", channel: "" } as any,
      dateRange: undefined,
      viewType: "campaign",
      metricPreset: "cpi",
      rows: [
        {
          id: "cmp_1",
          name: "Campaign CPI",
          status: "active",
          spend_cpi: 12.34,
          cpi: 1.23,
          cpm: 4.56,
          ctr: 7.89,
          cti: 0.12,
          spend_roas: 0,
          cpd: 0,
          roas_1: 0,
          roas_3: 0,
          roas_7: 0,
          cv_7: 0,
        },
      ] as any,
    });

    expect(prompt).toContain("Metric preset: cpi");
    expect(prompt).toContain("spend=12.34 | cpi=1.23 | cpm=4.56 | ctr=7.89 | cti=0.12");
    expect(prompt).not.toContain("roas1=");
  });

  it("reduceInsightEvent parses streaming text and done states", () => {
    const first = reduceInsightEvent({
      text: "",
      event: { type: "stream_delta", content: "hello " },
    });
    expect(first.text).toBe("hello");
    expect(first.done).toBe(false);

    const second = reduceInsightEvent({
      text: "hello",
      event: { type: "stream_delta", content: "world" },
    });
    expect(second.text).toBe("helloworld");
    expect(second.done).toBe(false);

    const finalized = reduceInsightEvent({
      text: second.text,
      event: { type: "assistant_text", content: "hello world", finalized: true },
    });
    expect(finalized.text).toBe("hello world");

    const done = reduceInsightEvent({
      text: finalized.text,
      event: { type: "result", output: "" },
    });
    expect(done.done).toBe(true);
    expect(done.text).toBe("hello world");
  });

  it("reduceInsightEvent maps error payload to message", () => {
    const result = reduceInsightEvent({
      text: "partial",
      event: { type: "error", code: "UNKNOWN_AGENT", message: "unknown agent" },
    });

    expect(result.done).toBe(true);
    expect(result.error).toContain("Agent này không khả dụng");
  });
});
