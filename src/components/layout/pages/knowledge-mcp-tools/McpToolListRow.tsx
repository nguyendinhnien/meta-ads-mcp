"use client";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { McpTool } from "@/lib/types/mcp-tool";
import { InputSchemaTable } from "./InputSchemaTable";
import { OutputSchemaSection } from "./OutputSchemaSection";
import { VI_LABELS } from "./strings";

const DESCRIPTION_TRUNCATE = 110;

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function groupLabel(group: McpTool["group"]) {
  return group === "analysis"
    ? VI_LABELS.group_label_analysis
    : VI_LABELS.group_label_metric;
}

export function McpToolListRow({
  tool,
  expanded,
  onToggle,
}: {
  tool: McpTool;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <TableRow
        onClick={onToggle}
        className={cn(
          "cursor-pointer hover:bg-muted/40",
          expanded && "bg-muted/30",
        )}
        data-testid={`mcp-tool-row-${tool.name}`}
        aria-expanded={expanded}
        aria-label={`MCP tool: ${tool.name}`}
      >
        <TableCell className="w-8">
          {expanded ? (
            <ChevronDownIcon className="size-4" />
          ) : (
            <ChevronRightIcon className="size-4" />
          )}
        </TableCell>
        <TableCell className="font-mono text-sm font-medium">
          <span className="flex items-center gap-2">
            {tool.name}
            {tool.outputSchema && (
              <span
                className="inline-block size-2 shrink-0 rounded-full bg-emerald-500"
                title={VI_LABELS.output_schema_indicator_title}
              />
            )}
          </span>
        </TableCell>
        <TableCell className="text-sm">
          {expanded ? tool.description : truncate(tool.description, DESCRIPTION_TRUNCATE)}
        </TableCell>
        <TableCell className="w-28">
          <Badge variant={tool.group === "analysis" ? "default" : "secondary"}>
            {groupLabel(tool.group)}
          </Badge>
        </TableCell>
        <TableCell className="w-24 font-mono text-xs text-muted-foreground">
          {tool.version ?? "—"}
        </TableCell>
      </TableRow>
      {expanded ? (
        <TableRow
          data-testid={`mcp-tool-detail-${tool.name}`}
          className="hover:bg-transparent"
        >
          <TableCell colSpan={5} className="bg-muted/20 p-4">
            <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
              {VI_LABELS.field_input_schema}
            </div>
            <InputSchemaTable schema={tool.inputSchema} />
            {"outputSchema" in tool && tool.outputSchema && (
              <>
                <div className="mt-4 mb-2 text-xs font-semibold uppercase text-muted-foreground">
                  {VI_LABELS.field_output_schema}
                </div>
                <OutputSchemaSection schema={tool.outputSchema} />
              </>
            )}
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
