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
import type { McpTool } from "@/lib/types/mcp-tool";
import { McpToolListRow } from "./McpToolListRow";
import { VI_LABELS } from "./strings";

export function McpToolsList({
  tools,
  isLoading,
  isError,
  hasFilter,
}: {
  tools: McpTool[];
  isLoading: boolean;
  isError: boolean;
  hasFilter: boolean;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const colCount = 5;

  return (
    <div className="bg-muted/30 mx-4 mb-4 rounded-xl">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>{VI_LABELS.field_name}</TableHead>
              <TableHead>{VI_LABELS.field_description}</TableHead>
              <TableHead className="w-28">{VI_LABELS.field_group}</TableHead>
              <TableHead className="w-24">{VI_LABELS.field_version}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError ? (
              <TableRow>
                <TableCell colSpan={colCount} className="p-10 text-center">
                  {VI_LABELS.toast_error_generic}
                </TableCell>
              </TableRow>
            ) : null}
            {isLoading && tools.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={colCount}
                  className="text-muted-foreground p-10 text-center"
                >
                  {VI_LABELS.loading}
                </TableCell>
              </TableRow>
            ) : null}
            {!isLoading && !isError && tools.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={colCount}
                  className="text-muted-foreground p-10 text-center"
                >
                  {hasFilter
                    ? VI_LABELS.empty_state_no_match
                    : VI_LABELS.empty_state_no_data}
                </TableCell>
              </TableRow>
            ) : null}
            {tools.map((t) => (
              <McpToolListRow
                key={t.name}
                tool={t}
                expanded={expanded === t.name}
                onToggle={() =>
                  setExpanded((cur) => (cur === t.name ? null : t.name))
                }
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
