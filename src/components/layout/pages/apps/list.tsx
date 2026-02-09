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
import { CreateUpdateApp } from "./create-update";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { CheckIcon, EditIcon, TrashIcon } from "lucide-react";

import { useApiApp } from "@/lib/hooks/use-api-app";
import { AppConfig } from "@/lib/types";

export const ListApps = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();

  const { isLoading, isError, getListApps, deleteApp } = useApiApp();

  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  // const workspaceCode = params.get("workspaceCode") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [appSelect, setAppSelect] = useState<AppConfig | undefined>();
  const [apps, setApps] = useState<AppConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreateApp, setOpenCreateApp] = useState<boolean>(false);
  const [openDeleteApp, setOpenDeleteApp] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (app: AppConfig) => {
    setAppSelect(app);
    setOpenCreateApp(true);
  };
  const handleConfirmDelete = (app: AppConfig) => {
    setAppSelect(app);
    setOpenDeleteApp(true);
  };
  const handleDeleteApp = async (app: AppConfig) => {
    // delete app via api
    setOpenDeleteApp(false);
    const payload = {
      // workspaceCode,
      appCode: app.appCode,
    };

    // Update workspace name
    const response = await deleteApp({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update app");
    } else {
      toast.success("Updated app successfully");
      setOpenCreateApp(false);
      triggerRefresh();
    }
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListApps({
        // workspaceCode,
        page,
        search,
        from,
        to,
      });
      const apps = responseData?.apps ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* apps.sort((a: AppConfig, b: AppConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setApps(apps);
      setTotalPages(totalPages);
    };
    fetchList();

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

  const handleSaveApp = async (app: AppConfig) => {
    console.log(app);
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
              <TableHead>App</TableHead>
              <TableHead className="w-[200px]">Application Id</TableHead>
              <TableHead className="w-[100px]">Platform</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {isLoading && apps.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && apps.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {apps.map((app, index) => (
              <TableRow key={index}>
                <TableCell>
                  {app.logoUrl != "" && <img src={app.logoUrl} className="w-10 rounded"></img>}
                </TableCell>
                <TableCell className="text-base font-bold">
                  <div className="flex items-center gap-2">
                    {app.name}
                    {app?.haveEvent ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <CheckIcon className="ml-auto text-blue-600" />
                        </TooltipTrigger>
                        <TooltipContent>Have event</TooltipContent>
                      </Tooltip>
                    ) : (
                      <CheckIcon className="ml-auto text-blue-600 opacity-0" />
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-base">{app.applicationId}</TableCell>
                <TableCell>{app.platform}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button onClick={() => handleEdit(app)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    <Button onClick={() => handleConfirmDelete(app)} variant="outline" size="sm">
                      <TrashIcon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={5}>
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
      <CreateUpdateApp
        triggerRefresh={triggerRefresh}
        appSelect={appSelect}
        setAppSelect={setAppSelect}
        openCreateApp={openCreateApp}
        setOpenCreateApp={setOpenCreateApp}
      />
      <ConfirmAlert
        title="Delete App"
        description={`Are you sure you want to delete this app "${appSelect?.name}"?`}
        open={openDeleteApp}
        setOpen={setOpenDeleteApp}
        onConfirm={() => {
          if (appSelect) {
            handleDeleteApp(appSelect);
          }
        }}
        isLoading={isLoading}
      />
    </div>
  );
};
