"use client";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Metric } from "@/lib/types/metric";
import { MetricListRow, buildMetricColumns } from "./MetricListRow";
import { VI_LABELS } from "./strings";

export function MetricsList({
  metrics,
  isLoading,
  isError,
  hasFilter,
}: {
  metrics: Metric[];
  isLoading: boolean;
  isError: boolean;
  hasFilter: boolean;
}) {
  const router = useRouter();
  const columns = buildMetricColumns();

  return (
    <div className="bg-muted/30 mx-4 mb-4 rounded-xl">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c, i) => (
                <TableHead key={i} className={c.className}>
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-10 text-center">
                  {VI_LABELS.toast_error_generic}
                </TableCell>
              </TableRow>
            ) : null}
            {isLoading && metrics.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="p-10 text-center text-muted-foreground"
                >
                  {VI_LABELS.btn_submitting}
                </TableCell>
              </TableRow>
            ) : null}
            {!isLoading && !isError && metrics.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="p-10 text-center text-muted-foreground"
                >
                  {hasFilter
                    ? VI_LABELS.empty_state_no_match
                    : VI_LABELS.empty_state_no_data}
                </TableCell>
              </TableRow>
            ) : null}
            {metrics.map((m) => (
              <MetricListRow
                key={m.id}
                metric={m}
                onClick={() => router.push(`/knowledge/metrics/edit?id=${m.id}`)}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
