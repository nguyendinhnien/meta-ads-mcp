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
import { CreateUpdateWorkspace } from "./create-update";
import { UpdateAccessToken } from "./update-access-token";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn, collectLog } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EditIcon, EllipsisVerticalIcon, FileKey2Icon, KeyIcon, TrashIcon, Users2Icon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useRouter } from "next/navigation"; // For Client

import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { UserConfig, WorkspaceConfig } from "@/lib/types";

import { ManageMembers } from "./manage-members";
import { CheckPageAppModal } from "./modal-check";
import { FeaturesConst } from "@/constants/build-config";
import { ChangeGoogleAdsKey } from "./change-google-ads-key";

export const ListWorkspaces = ({
  rand,
  triggerRefresh,
  users,
}: {
  rand: number;
  triggerRefresh: () => void;
  users: UserConfig[];
}) => {
  const { keys } = useKeys();
  const router = useRouter();

  const {
    isLoading,
    isError,
    getListWorkspaces,
    deleteWorkspace,
    updateWorkspace,
    assignUserWorkspace,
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
  const pages = keys?.pages ?? [];
  const apps = keys?.apps ?? [];
  const games = keys?.games ?? [];
  const countries = keys?.countries ?? [];
  const adAccounts = keys?.adAccounts ?? [];

  const [workspaceSelect, setWorkspaceSelect] = useState<WorkspaceConfig | undefined>();
  const [workspaces, setWorkspaces] = useState<WorkspaceConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreateWorkspace, setOpenCreateWorkspace] = useState<boolean>(false);
  const [openUpdateAccessToken, setOpenUpdateAccessToken] = useState<boolean>(false);
  const [openChangeGoogleAdsKey, setOpenChangeGoogleAdsKey] = useState<boolean>(false);
  const [openDeleteWorkspace, setOpenDeleteWorkspace] = useState<boolean>(false);
  const [openCheckWorkspace, setOpenCheckWorkspace] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (workspace: WorkspaceConfig) => {
    setWorkspaceSelect(workspace);
    setOpenCreateWorkspace(true);
  };
  const handleChangeGoogleAdsKey = (workspace: WorkspaceConfig) => {
    setWorkspaceSelect(workspace);
    setOpenChangeGoogleAdsKey(true);
  };
  const handleEditAccessToken = (workspace: WorkspaceConfig) => {
    setWorkspaceSelect(workspace);
    setOpenUpdateAccessToken(true);
  };
  const handleOpenCheck = (workspace: WorkspaceConfig | undefined) => {
    setWorkspaceSelect(workspace);
    if (workspace) {
      setOpenCheckWorkspace(true);
    } else {
      setOpenCheckWorkspace(false);
    }
  };
  const handleConfirmDelete = (workspace: WorkspaceConfig) => {
    setWorkspaceSelect(workspace);
    setOpenDeleteWorkspace(true);
  };
  const handleDeleteWorkspace = async (workspace: WorkspaceConfig) => {
    // delete workspace via api
    setOpenDeleteWorkspace(false);
    const payload = {
      workspaceCode: workspace.workspaceCode,
    };

    // Update workspace name
    const response = await deleteWorkspace({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      toast.success("Updated workspace successfully");
      setOpenCreateWorkspace(false);
      triggerRefresh();
    }
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListWorkspaces({
        page,
        search,
        from,
        to,
      });
      const workspaces = responseData?.workspaces ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* workspaces.sort((a: WorkspaceConfig, b: WorkspaceConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setWorkspaces(workspaces);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_WORKSPACE",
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

  const handleSaveWorkspace = async (workspace: WorkspaceConfig) => {
    console.log(workspace);
  };

  const handleActive = async (checked: boolean, workspaceCode: string) => {
    const payload = {
      workspaceCode: workspaceCode,
      isActive: checked,
    };
    const response = await updateWorkspace({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      triggerRefresh();
    }
  };

  const handleAssignUser = async (workspaceCode: string, userCode: string, role: string) => {
    const payload = {
      workspaceCode: workspaceCode,
      userCode: userCode,
      role: role,
    };
    const response = await assignUserWorkspace({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      triggerRefresh();
    }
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
              <TableHead className="w-[70px]"></TableHead>
              <TableHead>Workspace</TableHead>
              <TableHead className="w-[150px] text-center">Operator</TableHead>
              <TableHead className="w-[170px] text-center">Approver L1</TableHead>
              <TableHead className="w-[150px] text-center">Approver L2</TableHead>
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
            {isLoading && workspaces.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && workspaces.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {workspaces.map((workspace, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Switch
                    checked={workspace.isActive}
                    onCheckedChange={(checked) => handleActive(checked, workspace.workspaceCode)}
                  />
                </TableCell>
                <TableCell><span className="text-base font-bold">{workspace.name}</span><br />
                  <span className="text-sm text-muted">{workspace.workspaceCode}</span></TableCell>
                <TableCell className="text-center text-base">
                  <ManageMembers
                    role="operator"
                    handleAssignUser={handleAssignUser}
                    users={users}
                    workspace={workspace}
                  />
                </TableCell>
                <TableCell className="text-center text-base">
                  <ManageMembers
                    role="approverL1"
                    handleAssignUser={handleAssignUser}
                    users={users}
                    workspace={workspace}
                  />
                </TableCell>
                <TableCell className="text-center text-base">
                  <ManageMembers
                    role="approverL2"
                    handleAssignUser={handleAssignUser}
                    users={users}
                    workspace={workspace}
                  />
                </TableCell>
                <TableCell>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant={"outline"}>
                        <EllipsisVerticalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56">
                      <DropdownMenuGroup>
                        {FeaturesConst.checkPermissionAppPage && <DropdownMenuItem onClick={() => handleOpenCheck(workspace)}>
                          <KeyIcon />
                          <span>Check Permission</span>
                        </DropdownMenuItem>}
                        <DropdownMenuItem onClick={() => handleEditAccessToken(workspace)}>
                          <FileKey2Icon />
                          <span>Change Access Token</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleChangeGoogleAdsKey(workspace)}>
                          <FileKey2Icon />
                          <span>Change Google Ads Key</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(workspace)}>
                          <EditIcon />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled
                          onClick={() => handleConfirmDelete(workspace)}>
                          <TrashIcon />
                          <span>Delete</span>
                        </DropdownMenuItem>

                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>


                  {/* <div className="flex space-x-2">
                    <Button onClick={() => handleEdit(workspace)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    <Button
                      disabled
                      onClick={() => handleConfirmDelete(workspace)}
                      variant="outline"
                      size="sm"
                    >
                      <TrashIcon />
                    </Button>
                  </div> */}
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
      {<CreateUpdateWorkspace
        triggerRefresh={triggerRefresh}
        workspaceSelect={workspaceSelect}
        setWorkspaceSelect={setWorkspaceSelect}
        openCreateWorkspace={openCreateWorkspace}
        setOpenCreateWorkspace={setOpenCreateWorkspace}
        pages={pages}
        apps={apps}
        games={games}
        adAccounts={adAccounts}
        countries={countries}
      />}
      {<UpdateAccessToken
        triggerRefresh={triggerRefresh}
        workspaceSelect={workspaceSelect}
        setWorkspaceSelect={setWorkspaceSelect}
        openUpdateAccessToken={openUpdateAccessToken}
        setOpenUpdateAccessToken={setOpenUpdateAccessToken}
      />}
      {<ChangeGoogleAdsKey
        triggerRefresh={triggerRefresh}
        workspaceSelect={workspaceSelect}
        setWorkspaceSelect={setWorkspaceSelect}
        openChangeGoogleAdsKey={openChangeGoogleAdsKey}
        setOpenChangeGoogleAdsKey={setOpenChangeGoogleAdsKey}
      />}
      <ConfirmAlert
        title="Delete Workspace"
        description={`Are you sure you want to delete this workspace "${workspaceSelect?.name}"?`}
        open={openDeleteWorkspace}
        setOpen={setOpenDeleteWorkspace}
        onConfirm={() => {
          if (workspaceSelect) {
            handleDeleteWorkspace(workspaceSelect);
          }
        }}
        isLoading={isLoading}
      />
      {workspaceSelect && openCheckWorkspace && <CheckPageAppModal apps={apps} pages={pages} workspaceSelect={workspaceSelect} handleOpenCheck={handleOpenCheck} />}
    </div>
  );
};
