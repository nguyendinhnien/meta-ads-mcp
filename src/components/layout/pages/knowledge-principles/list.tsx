"use client";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { useKeys } from "@/providers/keys-provider";
import type { Principle } from "@/lib/types/principle";
import { canApprovePrinciple } from "@/lib/hooks/use-principle-approval";
import { PrincipleListRow } from "./PrincipleListRow";
import { VI_LABELS } from "./strings";

export function PrinciplesList({
  principles,
  isLoading,
  isError,
}: {
  principles: Principle[];
  isLoading: boolean;
  isError: boolean;
}) {
  const router = useRouter();
  const { keys } = useKeys();
  const currentUserCode = keys?.userInfo?.userCode;

  const handleRowClick = (p: Principle) => {
    if (canApprovePrinciple(p, currentUserCode)) {
      router.push(`/knowledge/principles/review?id=${p.id}`);
    } else {
      router.push(`/knowledge/principles/edit?id=${p.id}`);
    }
  };

  return (
    <div className="bg-muted/30 mx-4 mb-4 rounded-xl">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{VI_LABELS.field_principle_text}</TableHead>
              <TableHead className="w-40">{VI_LABELS.field_domain}</TableHead>
              <TableHead className="w-40">{VI_LABELS.field_status}</TableHead>
              <TableHead className="w-64"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError ? (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  {VI_LABELS.toast_error_generic}
                </TableCell>
              </TableRow>
            ) : null}
            {isLoading && principles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : null}
            {!isLoading && !isError && principles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  {VI_LABELS.empty_state}
                </TableCell>
              </TableRow>
            ) : null}
            {principles.map((p) => (
              <PrincipleListRow
                key={p.id}
                principle={p}
                onClick={() => handleRowClick(p)}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
