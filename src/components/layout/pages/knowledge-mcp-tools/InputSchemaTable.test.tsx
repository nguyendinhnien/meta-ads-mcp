import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { InputSchemaTable } from "./InputSchemaTable";

function renderSchema(schema: Parameters<typeof InputSchemaTable>[0]["schema"]) {
  render(<InputSchemaTable schema={schema} />);
}

describe("InputSchemaTable", () => {
  it("shows empty-state copy when properties is missing or empty", () => {
    renderSchema({ type: "object" });
    expect(
      screen.getByText("Tool này không nhận tham số."),
    ).toBeInTheDocument();
  });

  it("marks required params as Có and optional as Không", () => {
    renderSchema({
      type: "object",
      required: ["adAccountId"],
      properties: {
        adAccountId: { type: "string", description: "ID account." },
        windowDays: { type: "integer", description: "Lookback days." },
      },
    });
    expect(screen.getByText("adAccountId")).toBeInTheDocument();
    expect(screen.getByText("windowDays")).toBeInTheDocument();
    expect(screen.getByText("Có")).toBeInTheDocument();
    expect(screen.getByText("Không")).toBeInTheDocument();
  });

  it("renders enum union as type when enum is present", () => {
    renderSchema({
      type: "object",
      properties: {
        scope: {
          type: "string",
          enum: ["campaign", "adset"],
          description: "scope",
        },
      },
    });
    expect(screen.getByText("campaign | adset")).toBeInTheDocument();
  });
});
