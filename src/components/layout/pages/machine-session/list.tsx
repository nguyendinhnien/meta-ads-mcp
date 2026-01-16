"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Separator } from "@/components/ui/separator";
import { Loader2Icon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useApiSession } from "@/lib/hooks/use-api-session";
import { SessionConfig } from "@/lib/types";
import { toast } from "sonner";
import { SkeletonLoading } from "./SkeletonLoading";
import { SessionItem } from "./session-item";

// Static values hoisted outside component for performance
const REFRESH_INTERVAL = 15000;

export const ListQueue = () => {
  const { keys } = useKeys();
  const { isLoading, isError, getListSessions, deleteSession } = useApiSession();

  const params = useSearchParams();

  // Extract primitive values directly - no need to memoize primitives
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const userInfo = keys.userInfo;
  const isAdmin = useMemo(() => Boolean(userInfo?.permission?.admin), [userInfo]);

  const [listSession, setListSession] = useState<SessionConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");
  const [showConfirmTurn, setShowConfirmTurn] = useState<string>("");
  const [selectedSessions, setSelectedSessions] = useState<SessionConfig[]>([]);

  // Memoized fetch function to prevent recreation on every render
  const fetchList = useCallback(async () => {
    const responseData = await getListSessions({
      workspaceCode,
      page,
      search,
      from,
      to,
    });
    if (responseData?.error) {
      // Force logout if error
      // document.location.href = "/login";
      return;
    }
    const listSessions = responseData?.sessions ?? [];
    const totalPages = responseData?.totalPages ?? 0;

    setListSession(listSessions);
    setTotalPages(totalPages);
  }, [getListSessions, workspaceCode, page, search, from, to]);

  // Effect for immediate fetch when search params change
  useEffect(() => {
    if (!userInfo) return;
    fetchList();
  }, [userInfo, fetchList]);

  // Separate effect for periodic refresh interval
  useEffect(() => {
    if (!userInfo) return;

    const intervalId = setInterval(() => {
      fetchList();
    }, REFRESH_INTERVAL);

    return () => clearInterval(intervalId);
  }, [userInfo, fetchList]);

  // Use useCallback to create stable event handlers and prevent unnecessary re-renders
  const handlePage = useCallback((e: React.MouseEvent, type: string) => {
    e.preventDefault();
    const newPage = type === "next" ? page + 1 : page - 1;
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  }, [page]);

  const handleSelect = useCallback((action: string, session: SessionConfig) => {
    setShowConfirmTurn(action);
    setSelectedSessions([session]);
  }, []);

  const handleCloseAction = useCallback(() => {
    setShowConfirmTurn("");
    setSelectedSessions([]);
  }, []);

  const handleConfirmAction = useCallback(async () => {
    const sessionsToDelete = selectedSessions;

    setShowConfirmTurn("");
    setSelectedSessions([]);

    // Delete sessions in parallel using Promise.all
    const deletePromises = sessionsToDelete.map((session) => deleteSession(session));
    const responses = await Promise.all(deletePromises);

    // Check if all deletions were successful
    const hasFailures = responses.some((response) => response.result !== "success");

    if (hasFailures) {
      toast.error("Failed to delete some sessions");
    } else {
      toast.success(`Deleted ${sessionsToDelete.length} session(s) successfully`);
      // Refresh the list after successful deletion
      await fetchList();
    }
  }, [selectedSessions, deleteSession, fetchList]);

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-4 rounded-xl p-4 pb-0">
        <div className="w-[180px] text-right">Created Time</div>
        {/* <Separator orientation="vertical" />
        <div className="w-[110px] text-left">User</div> */}
        {/* <Separator orientation="vertical" />
        <div className="w-[110px] text-center">Status</div> */}
        <Separator orientation="vertical" />
        <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Title
        </div>
      </div>

      {isLoading && listSession.length === 0 ? (
        <SkeletonLoading />
      ) : !isLoading && listSession.length === 0 ? (
        <div className="p-10">No data found</div>
      ) : null}
      {listSession.map((session) => (
        <SessionItem
          key={session.sessionCode}
          session={session}
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
          isAdmin={isAdmin}
          onSelect={handleSelect}
        />
      ))}

      <div className="relative w-full rounded-xl p-4 shadow-md">
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page === 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={showConfirmTurn !== ""}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Session</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure to <b className="uppercase">{showConfirmTurn}</b> this session?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading} onClick={handleCloseAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="w-[90px]" disabled={isLoading} onClick={handleConfirmAction}>
              {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
