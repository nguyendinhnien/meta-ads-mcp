"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ConfirmAlert from "@/components/custom/confirm-alert";
import { useKeys } from "@/providers/keys-provider";
import { CreateUpdatePage } from "./create-update";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn, collectLog } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EditIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation"; // For Client

import { useApiPage } from "@/lib/hooks/use-api-page";
import { PageConfig, WorkspaceConfig } from "@/lib/types";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { ManageWorkspaces } from "./manage-workspaces";

export const ListPages = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListPages, deletePage } = useApiPage();
  const {
    getListWorkspaces,
  } = useApiWorkspace();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [pageSelect, setPageSelect] = useState<PageConfig | undefined>();
  const [pages, setPages] = useState<PageConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [workspaces, setWorkspaces] = useState<WorkspaceConfig[]>([]);
  const [openCreatePage, setOpenCreatePage] = useState<boolean>(false);
  const [openDeletePage, setOpenDeletePage] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (page: PageConfig) => {
    setPageSelect(page);
    setOpenCreatePage(true);
  };
  const handleConfirmDelete = (page: PageConfig) => {
    setPageSelect(page);
    setOpenDeletePage(true);
  };
  const handleDeletePage = async (page: PageConfig) => {
    // delete page via api
    setOpenDeletePage(false);
    const payload = {
      pageCode: page.pageCode,
    };

    // Update workspace name
    const response = await deletePage({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update page");
    } else {
      toast.success("Updated page successfully");
      setOpenCreatePage(false);
      triggerRefresh();
    }
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListPages({
        page,
        search,
        from,
        to,
      });
      const pages = responseData?.pages ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* pages.sort((a: PageConfig, b: PageConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setPages(pages);
      setTotalPages(totalPages);
    };
    fetchList();

    const fetchWorkspaces = async () => {
      const responseData = await getListWorkspaces({
        limit: 99999,
        isActive: 1
      });
      const workspaces = responseData?.workspaces ?? [];
      setWorkspaces(workspaces);
    };
    fetchWorkspaces();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_APP",
    });
  }, [rand, page, search, from, to]);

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

  const handleSavePage = async (page: PageConfig) => {
    console.log(page);
  };

  const handleAssignWorkspace = async (workspaceCode: string, userCode: string) => {
    const payload = {
      workspaceCode: workspaceCode,
      userCode: userCode,
    };
    /* const response = await assignPageWorkspace({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update page");
    } else {
      triggerRefresh();
    } */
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
              <TableHead className="w-[60px]"></TableHead>
              <TableHead>Page</TableHead>
              {/* <TableHead className="w-[200px]">Workspaces</TableHead> */}
              <TableHead className="w-[200px]">Page Id</TableHead>
              <TableHead className="w-[60px]"></TableHead>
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
            {isLoading && pages.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && pages.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {pages.map((page, index) => (
              <TableRow key={index}>
                <TableCell>
                  {page.logoUrl != "" && <img src={page.logoUrl} className="w-10 rounded"></img>}
                </TableCell>
                <TableCell className="text-base font-bold">{page.name}</TableCell>
                {/* <TableCell className="text-center text-base">
                  <ManageWorkspaces
                    handleAssignWorkspace={handleAssignWorkspace}
                    workspaces={workspaces}
                    page={page}
                  />
                </TableCell> */}
                <TableCell className="text-base">{page.pageId}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button onClick={() => handleEdit(page)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    <Button onClick={() => handleConfirmDelete(page)} variant="outline" size="sm">
                      <TrashIcon />
                    </Button>
                  </div>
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
      <CreateUpdatePage
        triggerRefresh={triggerRefresh}
        pageSelect={pageSelect}
        setPageSelect={setPageSelect}
        openCreatePage={openCreatePage}
        setOpenCreatePage={setOpenCreatePage}
      />
      <ConfirmAlert
        title="Delete Page"
        description={`Are you sure you want to delete this page "${pageSelect?.name}"?`}
        open={openDeletePage}
        setOpen={setOpenDeletePage}
        onConfirm={() => {
          if (pageSelect) {
            handleDeletePage(pageSelect);
          }
        }}
        isLoading={isLoading}
      />
    </div>
  );
};
