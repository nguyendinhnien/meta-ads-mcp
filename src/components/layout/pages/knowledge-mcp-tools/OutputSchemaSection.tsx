"use client";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { McpToolOutputSchema, McpToolOutputSchemaProperty } from "@/lib/types/mcp-tool";
import { VI_LABELS } from "./strings";

function resolveOutputType(prop: McpToolOutputSchemaProperty): string {
  if (prop.$ref) {
    return prop.$ref.split("/").pop() ?? prop.$ref;
  }
  if (prop.type === "array" && prop.items) {
    return resolveOutputType(prop.items) + "[]";
  }
  return prop.type ?? "—";
}

export function OutputSchemaSection({ schema }: { schema: McpToolOutputSchema }) {
  const [rawOpen, setRawOpen] = useState(false);

  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(properties);
  const { examples, ...schemaWithoutExamples } = schema;

  return (
    <div>
      {entries.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-48 font-mono text-xs">
                {VI_LABELS.schema_col_param}
              </TableHead>
              <TableHead className="w-48">{VI_LABELS.schema_col_type}</TableHead>
              <TableHead className="w-24">{VI_LABELS.schema_col_required}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map(([key, prop]) => (
              <TableRow key={key}>
                <TableCell className="font-mono text-xs">{key}</TableCell>
                <TableCell className="font-mono text-xs">{resolveOutputType(prop)}</TableCell>
                <TableCell>
                  {required.has(key)
                    ? VI_LABELS.schema_required_yes
                    : VI_LABELS.schema_required_no}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <button
        type="button"
        onClick={() => setRawOpen((v) => !v)}
        className="mt-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
        data-testid="output-schema-raw-toggle"
      >
        {rawOpen ? VI_LABELS.output_schema_raw_hide : VI_LABELS.output_schema_raw_show}
      </button>

      {rawOpen && (
        <pre
          className="mt-2 rounded bg-muted/40 p-3 text-xs overflow-auto max-h-96"
          data-testid="output-schema-raw"
        >
          {JSON.stringify(schemaWithoutExamples, null, 2)}
        </pre>
      )}

      {examples !== undefined && examples[0] !== undefined && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
            {VI_LABELS.output_schema_demo}
          </div>
          <pre
            className="rounded bg-muted/40 p-3 text-xs overflow-auto max-h-96"
            data-testid="output-schema-demo"
          >
            {JSON.stringify(examples[0], null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
