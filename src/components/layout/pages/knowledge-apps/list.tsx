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
import type { App } from "@/lib/types/app";
import { AppListRow, buildAppColumns } from "./AppListRow";
import { VI_LABELS } from "./strings";

export function AppsList({
  apps,
  scopedAppNames,
  isLoading,
  isError,
  hasFilter,
}: {
  apps: App[];
  scopedAppNames?: Set<string>;
  isLoading: boolean;
  isError: boolean;
  hasFilter: boolean;
}) {
  const router = useRouter();
  const columns = buildAppColumns();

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
                <TableCell
                  colSpan={columns.length}
                  className="p-10 text-center"
                >
                  {VI_LABELS.toast_error_generic}
                </TableCell>
              </TableRow>
            ) : null}
            {isLoading && apps.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="p-10 text-center text-muted-foreground"
                >
                  {VI_LABELS.btn_submitting}
                </TableCell>
              </TableRow>
            ) : null}
            {!isLoading && !isError && apps.length === 0 ? (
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
            {apps.map((app) => (
              <AppListRow
                key={app.id}
                app={app}
                scopedAppNames={scopedAppNames}
                onClick={() => router.push(`/knowledge/apps/edit?id=${app.id}`)}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
