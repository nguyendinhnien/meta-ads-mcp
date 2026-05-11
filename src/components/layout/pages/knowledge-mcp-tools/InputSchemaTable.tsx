"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { McpToolInputSchema } from "@/lib/types/mcp-tool";
import { VI_LABELS } from "./strings";

function formatType(type: string | undefined, enumValues: unknown[] | undefined) {
  if (Array.isArray(enumValues) && enumValues.length > 0) {
    return enumValues.map((v) => String(v)).join(" | ");
  }
  return type ?? "—";
}

export function InputSchemaTable({ schema }: { schema: McpToolInputSchema }) {
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(properties);

  if (entries.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{VI_LABELS.schema_empty}</p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-48 font-mono text-xs">
            {VI_LABELS.schema_col_param}
          </TableHead>
          <TableHead className="w-40">{VI_LABELS.schema_col_type}</TableHead>
          <TableHead className="w-24">{VI_LABELS.schema_col_required}</TableHead>
          <TableHead>{VI_LABELS.schema_col_description}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map(([key, value]) => (
          <TableRow key={key}>
            <TableCell className="font-mono text-xs">{key}</TableCell>
            <TableCell className="font-mono text-xs">
              {formatType(value.type, value.enum)}
            </TableCell>
            <TableCell>
              {required.has(key)
                ? VI_LABELS.schema_required_yes
                : VI_LABELS.schema_required_no}
            </TableCell>
            <TableCell className="text-sm">{value.description ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
