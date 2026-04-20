import { describe, it, expect } from "vitest";
import {
  deriveIntentFields,
  deriveIntentRowsFromClarifications,
  mergeIntentRows,
  questionIdToReceiptLabel,
} from "./derive-intent-fields";
import type { ToolCall } from "../../chat-types";
import type { ClarificationAnswer } from "../../GlobalChatContext";

function tool(name: string, input: Record<string, unknown>): ToolCall {
  return { name, input };
}

describe("deriveIntentFields", () => {
  it("returns [] for empty or missing tool list", () => {
    expect(deriveIntentFields([])).toEqual([]);
    expect(deriveIntentFields(undefined)).toEqual([]);
  });

  it("ignores tools with no known input keys", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__get_workspace_context", { workspaceCode: "x" }),
        tool("mcp__campaign__emit_reasoning_bundle", { entries: [] }),
      ]),
    ).toEqual([]);
  });

  it("maps known input keys to labeled rows in canonical order", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__chat_first_create_campaign", {
          game_id: "cacheta_br",
          country_codes: ["BR"],
          platform: "Android",
          app_code: "app_xyz",
          page_code: "page_abc",
          optimization_goal: "APP_INSTALLS",
          adset_daily_budgets: [10, 10],
          saved_audience_ids: ["aud_1", "aud_2"],
          creative_pack_ids: ["asset_a", "asset_b"],
          status: "ACTIVE",
        }),
      ]),
    ).toEqual([
      { label: "Game", value: "cacheta_br" },
      { label: "Market", value: "BR" },
      { label: "Platform", value: "Android" },
      { label: "App", value: "app_xyz" },
      { label: "Page", value: "page_abc" },
      { label: "Optimization goal", value: "APP_INSTALLS" },
      { label: "Budget/adset", value: "$10/day × 2" },
      { label: "Audiences", value: "aud_1 · aud_2" },
      { label: "Creatives", value: "2 selected" },
      { label: "Status", value: "ACTIVE" },
    ]);
  });

  it("joins country_codes with separator when multiple", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__chat_first_create_campaign", { country_codes: ["US", "UK"] }),
      ]),
    ).toEqual([{ label: "Market", value: "US · UK" }]);
  });

  it("collapses audiences to a count when > 3", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__chat_first_create_campaign", {
          saved_audience_ids: ["a", "b", "c", "d"],
        }),
      ]),
    ).toEqual([{ label: "Audiences", value: "4 audiences" }]);
  });

  it("formats mixed budget values without collapsing", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__chat_first_create_campaign", {
          adset_daily_budgets: [10, 20, 30],
        }),
      ]),
    ).toEqual([{ label: "Budget/adset", value: "$10 · $20 · $30/day" }]);
  });

  it("later tool overrides earlier value for the same key", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__raise_clarification", { country_codes: ["US"] }),
        tool("mcp__campaign__chat_first_create_campaign", { country_codes: ["BR"] }),
      ]),
    ).toEqual([{ label: "Market", value: "BR" }]);
  });

  it("later tool with empty array does NOT clobber earlier real value", () => {
    expect(
      deriveIntentFields([
        tool("mcp__campaign__chat_first_create_campaign", {
          saved_audience_ids: ["aud_1"],
        }),
        tool("mcp__campaign__raise_clarification", {
          saved_audience_ids: [],
        }),
      ]),
    ).toEqual([{ label: "Audiences", value: "aud_1" }]);
  });

  it("later tool with blank string does NOT clobber earlier value", () => {
    expect(
      deriveIntentFields([
        tool("a", { platform: "Android" }),
        tool("b", { platform: "" }),
      ]),
    ).toEqual([{ label: "Platform", value: "Android" }]);
  });

  it("merges partial inputs across multiple tools", () => {
    expect(
      deriveIntentFields([
        tool("a", { game_id: "cacheta_br" }),
        tool("b", { country_codes: ["BR"] }),
        tool("c", { platform: "Android" }),
      ]),
    ).toEqual([
      { label: "Game", value: "cacheta_br" },
      { label: "Market", value: "BR" },
      { label: "Platform", value: "Android" },
    ]);
  });

  it("skips unknown keys but keeps known siblings in the same tool", () => {
    expect(
      deriveIntentFields([
        tool("x", {
          game_id: "cacheta_br",
          unknown_field: "should-be-ignored",
          deeply: { nested: "also-ignored" },
        }),
      ]),
    ).toEqual([{ label: "Game", value: "cacheta_br" }]);
  });
});

function answer(
  question_id: string,
  label: string,
  choice_ids: string[] = [],
): ClarificationAnswer {
  return {
    question_id,
    label,
    value: { kind: "choice", choice_ids },
  };
}

describe("questionIdToReceiptLabel", () => {
  it("maps known BE conventions (both bare and q_-prefixed) to receipt labels", () => {
    expect(questionIdToReceiptLabel("q_platform")).toBe("Platform");
    expect(questionIdToReceiptLabel("platforms")).toBe("Platform");
    expect(questionIdToReceiptLabel("audiences")).toBe("Audiences");
    expect(questionIdToReceiptLabel("q_audience")).toBe("Audiences");
    expect(questionIdToReceiptLabel("media")).toBe("Creatives");
    expect(questionIdToReceiptLabel("q_creative_pack")).toBe("Creatives");
    expect(questionIdToReceiptLabel("q_budget")).toBe("Budget/adset");
    expect(questionIdToReceiptLabel("budget")).toBe("Budget/adset");
  });

  it("returns null for unknown question_ids (silently skipped downstream)", () => {
    expect(questionIdToReceiptLabel("q_structure_mode")).toBeNull();
    expect(questionIdToReceiptLabel("random_id")).toBeNull();
  });
});

describe("deriveIntentRowsFromClarifications", () => {
  it("returns [] for empty input", () => {
    expect(deriveIntentRowsFromClarifications([])).toEqual([]);
  });

  it("maps a single answer to its receipt label", () => {
    expect(
      deriveIntentRowsFromClarifications([answer("q_platform", "Android", ["android"])]),
    ).toEqual([{ label: "Platform", value: "Android" }]);
  });

  it("preserves canonical LABEL_ORDER across multiple answers", () => {
    expect(
      deriveIntentRowsFromClarifications([
        answer("q_creatives", "2 creatives"),
        answer("q_platform", "Android", ["android"]),
        answer("q_audiences", "BR - Card Game"),
      ]),
    ).toEqual([
      { label: "Platform", value: "Android" },
      { label: "Audiences", value: "BR - Card Game" },
      { label: "Creatives", value: "2 creatives" },
    ]);
  });

  it("silently skips unknown question_ids", () => {
    expect(
      deriveIntentRowsFromClarifications([
        answer("q_structure_mode", "Split by audience"),
        answer("q_platform", "iOS"),
      ]),
    ).toEqual([{ label: "Platform", value: "iOS" }]);
  });

  it("later entry for the same receipt label overrides earlier one", () => {
    expect(
      deriveIntentRowsFromClarifications([
        answer("q_platform", "Android"),
        answer("q_platform", "iOS"),
      ]),
    ).toEqual([{ label: "Platform", value: "iOS" }]);
  });
});

describe("mergeIntentRows", () => {
  it("clarification rows override tool rows on label clash", () => {
    expect(
      mergeIntentRows(
        [
          { label: "Platform", value: "iOS" },
          { label: "Market", value: "US" },
        ],
        [{ label: "Platform", value: "Android" }],
      ),
    ).toEqual([
      { label: "Market", value: "US" },
      { label: "Platform", value: "Android" },
    ]);
  });

  it("tool rows survive when no clarification covers that label", () => {
    expect(
      mergeIntentRows(
        [{ label: "Game", value: "cacheta_br" }],
        [{ label: "Platform", value: "Android" }],
      ),
    ).toEqual([
      { label: "Game", value: "cacheta_br" },
      { label: "Platform", value: "Android" },
    ]);
  });

  it("both empty → []", () => {
    expect(mergeIntentRows([], [])).toEqual([]);
  });
});
