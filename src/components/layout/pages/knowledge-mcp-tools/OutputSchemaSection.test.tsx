import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OutputSchemaSection } from "./OutputSchemaSection";
import type { McpToolOutputSchema } from "@/lib/types/mcp-tool";

const schemaWithRefs: McpToolOutputSchema = {
  type: "object",
  required: ["metadata", "items"],
  properties: {
    metadata: { $ref: "#/$defs/PaginationMetadata" },
    items: { type: "array", items: { $ref: "#/$defs/TrackingCampaignItem" } },
  },
  $defs: {},
  examples: [{ metadata: { page: 1, page_size: 20, total_items: 5, total_pages: 1 }, items: [] }],
};

describe("OutputSchemaSection", () => {
  it("renders $ref type name in property table", () => {
    render(<OutputSchemaSection schema={schemaWithRefs} />);
    expect(screen.getByText("PaginationMetadata")).toBeInTheDocument();
    expect(screen.getByText("metadata")).toBeInTheDocument();
  });

  it("renders array of $ref as TypeName[]", () => {
    render(<OutputSchemaSection schema={schemaWithRefs} />);
    expect(screen.getByText("TrackingCampaignItem[]")).toBeInTheDocument();
    expect(screen.getByText("items")).toBeInTheDocument();
  });

  it("renders primitive type directly", () => {
    const schema: McpToolOutputSchema = {
      type: "object",
      required: ["metrics_count"],
      properties: { metrics_count: { type: "integer" } },
    };
    render(<OutputSchemaSection schema={schema} />);
    expect(screen.getByText("integer")).toBeInTheDocument();
  });

  it("raw schema toggle: hidden by default, shown on click, hidden on second click", () => {
    render(<OutputSchemaSection schema={schemaWithRefs} />);
    expect(screen.queryByTestId("output-schema-raw")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("output-schema-raw-toggle"));
    expect(screen.getByTestId("output-schema-raw")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("output-schema-raw-toggle"));
    expect(screen.queryByTestId("output-schema-raw")).not.toBeInTheDocument();
  });

  it("raw schema toggle does not include examples in raw output", () => {
    render(<OutputSchemaSection schema={schemaWithRefs} />);
    fireEvent.click(screen.getByTestId("output-schema-raw-toggle"));
    const raw = screen.getByTestId("output-schema-raw").textContent ?? "";
    expect(raw).not.toContain('"examples"');
  });

  it("shows demo response box when examples[0] is present", () => {
    render(<OutputSchemaSection schema={schemaWithRefs} />);
    expect(screen.getByTestId("output-schema-demo")).toBeInTheDocument();
  });

  it("does not show demo response box when examples is absent", () => {
    const { examples: _ex, ...noExamples } = schemaWithRefs;
    render(<OutputSchemaSection schema={noExamples} />);
    expect(screen.queryByTestId("output-schema-demo")).not.toBeInTheDocument();
  });

  it("marks required fields as Có and optional as Không", () => {
    const schema: McpToolOutputSchema = {
      type: "object",
      required: ["metadata"],
      properties: {
        metadata: { $ref: "#/$defs/Meta" },
        optional_field: { type: "string" },
      },
    };
    render(<OutputSchemaSection schema={schema} />);
    expect(screen.getByText("Có")).toBeInTheDocument();
    expect(screen.getByText("Không")).toBeInTheDocument();
  });
});
