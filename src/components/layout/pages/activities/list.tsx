"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn, collectLog, formatDateTime } from "@/lib/utils";
import { useState, useEffect } from "react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EditIcon, TrashIcon } from "lucide-react";
// import { useRouter } from "next/navigation"; // For Client

import { useApiActivity } from "@/lib/hooks/use-api-activity";
import { ActivityConfig, PageConfig } from "@/lib/types";

export const ListActivities = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();
  // const router = useRouter();

  const { isLoading, isError, getListActivities, } = useApiActivity();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [pageSelect, setPageSelect] = useState<PageConfig | undefined>();
  const [activities, setActivities] = useState<ActivityConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreatePage, setOpenCreatePage] = useState<boolean>(false);
  const [openDeletePage, setOpenDeletePage] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  useEffect(() => {
    if (!userInfo || !workspaceCode) return;

    const fetchList = async () => {
      const responseData = await getListActivities({
        workspaceCode,
        page,
        search,
        from,
        to,
      });
      const activities = responseData?.activities ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* activities.sort((a: PageConfig, b: PageConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setActivities(activities);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_APP",
    });
  }, [rand, page, search, from, to, workspaceCode]);

  const handlePage = (e: any, type: string) => {
    e.preventDefault();
    let newPage = page;
    if (type == "next") {
      newPage = newPage + 1;
    } else {
      newPage = newPage - 1;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };


  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Activity</TableHead>
              <TableHead className="w-[200px]">Activity details</TableHead>
              <TableHead>Items changed</TableHead>
              <TableHead className="w-[200px]">Changed by</TableHead>
              <TableHead className="w-[160px]">Created time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {isLoading && activities.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && activities.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {activities.map((activity, index) => (
              <TableRow key={index}>

                <TableCell className="text-base font-bold">{activity.actionCode}</TableCell>
                <TableCell className="text-base"></TableCell>
                <TableCell>

                </TableCell>
                <TableCell>

                </TableCell>
                <TableCell>
                  {formatDateTime(activity.createdTime)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={4}>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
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

    </div>
  );
};
