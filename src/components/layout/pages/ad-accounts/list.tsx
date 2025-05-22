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
import { CreateUpdateAdAccount } from "./create-update";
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

import { useApiAdAccount } from "@/lib/hooks/use-api-ad-account";
import { AdAccountConfig, WorkspaceConfig } from "@/lib/types";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { ManageWorkspaces } from "./manage-workspaces";

export const ListAdAccounts = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListAdAccounts, deleteAdAccount } = useApiAdAccount();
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

  const [adAccountSelect, setAdAccountSelect] = useState<AdAccountConfig | undefined>();
  const [adAccounts, setAdAccounts] = useState<AdAccountConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [workspaces, setWorkspaces] = useState<WorkspaceConfig[]>([]);
  const [openCreateAdAccount, setOpenCreateAdAccount] = useState<boolean>(false);
  const [openDeleteAdAccount, setOpenDeleteAdAccount] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (adAccount: AdAccountConfig) => {
    setAdAccountSelect(adAccount);
    setOpenCreateAdAccount(true);
  };
  const handleConfirmDelete = (adAccount: AdAccountConfig) => {
    setAdAccountSelect(adAccount);
    setOpenDeleteAdAccount(true);
  };
  const handleDeleteAdAccount = async (adAccount: AdAccountConfig) => {
    // delete adAccount via api
    setOpenDeleteAdAccount(false);
    const payload = {
      adAccountCode: adAccount.adAccountCode,
    };

    // Update workspace name
    const response = await deleteAdAccount({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update adAccount");
    } else {
      toast.success("Updated adAccount successfully");
      setOpenCreateAdAccount(false);
      triggerRefresh();
    }
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListAdAccounts({
        page,
        search,
        from,
        to,
      });
      const adAccounts = responseData?.adAccounts ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* adAccounts.sort((a: AdAccountConfig, b: AdAccountConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setAdAccounts(adAccounts);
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

  const handleSaveAdAccount = async (page: AdAccountConfig) => {
    console.log(page);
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
              <TableHead>Ad Account</TableHead>
              {/* <TableHead className="w-[200px]">Workspaces</TableHead> */}
              <TableHead className="w-[200px]">Ad Account Id</TableHead>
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
            {isLoading && adAccounts.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && adAccounts.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {adAccounts.map((adAccount, index) => (
              <TableRow key={index}>
                <TableCell>
                </TableCell>
                <TableCell className="text-base font-bold">{adAccount.adAccountName}</TableCell>
                {/* <TableCell className="text-center text-base">
                  <ManageWorkspaces
                    handleAssignWorkspace={handleAssignWorkspace}
                    workspaces={workspaces}
                    page={page}
                  />
                </TableCell> */}
                <TableCell className="text-base">{adAccount.adAccountId}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button onClick={() => handleEdit(adAccount)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    <Button onClick={() => handleConfirmDelete(adAccount)} variant="outline" size="sm">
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
      <CreateUpdateAdAccount
        triggerRefresh={triggerRefresh}
        adAccountSelect={adAccountSelect}
        setAdAccountSelect={setAdAccountSelect}
        openCreateAdAccount={openCreateAdAccount}
        setOpenCreateAdAccount={setOpenCreateAdAccount}
      />
      <ConfirmAlert
        title="Delete AdAccount"
        description={`Are you sure you want to delete this ad account "${adAccountSelect?.adAccountName}"?`}
        open={openDeleteAdAccount}
        setOpen={setOpenDeleteAdAccount}
        onConfirm={() => {
          if (adAccountSelect) {
            handleDeleteAdAccount(adAccountSelect);
          }
        }}
        isLoading={isLoading}
      />
    </div>
  );
};
