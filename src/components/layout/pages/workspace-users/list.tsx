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
import { CreateUpdateUser } from "./create-update";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { EditIcon, TrashIcon, Users2Icon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useRouter } from "next/navigation"; // For Client

import { useApiUser } from "@/lib/hooks/use-api-user";
import { UserConfig } from "@/lib/types";

import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";

export const ListUsers = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getUsers, updateUser } = useApiUser();
  const {
      isLoading: workspaceLoading,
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
  const workspace = keys.workspace;

  const games = keys?.games ?? [];
  const pages = keys?.pages ?? [];
  const apps = keys?.apps ?? [];

  const filterApps = apps.filter((app) => {
    return workspace?.manageApps.includes(app.appCode) || workspace?.manageApps.includes(app.applicationId);
  });

  const [userSelect, setUserSelect] = useState<UserConfig | undefined>();
  const [users, setUsers] = useState<UserConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreateUser, setOpenCreateUser] = useState<boolean>(false);
  const [openRemoveUser, setOpenRemoveUser] = useState<boolean>(false);

  const handleEdit = (user: UserConfig) => {
    setUserSelect(user);
    setOpenCreateUser(true);
  };
  const handleConfirmDelete = (user: UserConfig) => {
    setUserSelect(user);
    setOpenRemoveUser(true);
  };
  const handleRemoveUser = async (user: UserConfig) => {
    const role = workspace?.members?.find((u) => u.userCode === user.userCode)?.role;

    const payload = {
      workspaceCode: workspace?.workspaceCode,
      userCode: user.userCode,
      role,
    };
    const response = await assignUserWorkspace({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      triggerRefresh();
    }

  }
  // Get permission user for this workspace
  const role = userInfo?.workspaces?.find((w) => w.workspaceCode == workspace?.workspaceCode)?.role ?? "";
  const allowManageUsers = (userInfo && userInfo?.permission?.admin > 0) || role == "approverL1" || role == "approverL2";

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getUsers({
        limit: 9999,
        page,
        search,
        from,
        to,
        workspaceCode: workspace?.workspaceCode
      });
      const users = responseData?.users ?? [];
      const totalPages = responseData?.totalPages ?? 0;
      setUsers(users);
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

  const handleSaveUser = async (user: UserConfig) => {
    console.log(user);
  };

  const handleActive = async (checked: boolean, userCode: string) => {
    const payload = {
      userCode: userCode,
      isActive: checked,
    };
    const response = await updateUser({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update user");
    } else {
      triggerRefresh();
    }
  };


  const showRole = (user: UserConfig, showRoleName: boolean) => {
    // const userRole = workspace?.members?.find((u) => u.userCode === user.userCode)?.role;

    const workspaces = user?.workspaces ?? [];
    const userRole = workspaces.find((w) => w.workspaceCode === workspace?.workspaceCode)?.role;
    if (showRoleName === false) {
      return userRole;
    }

    if (userRole === "approverL1") {
      return "Approver L1";
    } else if (userRole === "approverL2") {
      return "Approver L2";
    } else if (userRole === "operator") {
      return "Operator";
    } else  {
      return "Unknown";
    }
  }

  const workspaces = userInfo?.workspaces ?? [];
  const myRole = workspaces.find((w) => w.workspaceCode === workspace?.workspaceCode)?.role ?? '';


  if (!workspace) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">No Workspace</h1>
          <p className="text-lg">Please select a workspace to manage users.</p>
        </div>
      </div>
    );
  }

  /**
   * Determines if the current user has permission to edit another user's details
   * based on hierarchical role-based access control (RBAC).
   *
   * Role hierarchy (highest to lowest):
   * - approverL2: Can edit all roles except other approverL2 users
   * - approverL1: Can only edit operator users
   * - operator: Cannot edit any users
   *
   * @param myRole - The current user's role in the workspace
   * @param user - The target user whose edit permission is being checked
   * @returns boolean indicating if edit is allowed
   */
  const allowEdit = (myRole: string, user: UserConfig): boolean => {

    if (user.userCode === userInfo?.userCode) {
      // Allow user to edit their own details
      return true;
    }
    const targetUserRole = showRole(user, false);

    // Role-based permission matrix
    const ROLE_PERMISSIONS: Record<string, string[]> = {
      approverL2: ['approverL1', 'operator'], // Can edit L1 and operators
      approverL1: ['operator'],               // Can only edit operators
      operator: []                            // Cannot edit anyone
    };

    // Get allowed roles for current user
    const allowedRoles = ROLE_PERMISSIONS[myRole] || [];

    // Check if target user's role is in the allowed list
    return allowedRoles.includes(targetUserRole as string);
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
              <TableHead className="w-[150px]">Domain</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="w-[150px] text-center">Role</TableHead>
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
            {isLoading && users.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && users.length == 0 && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {users.map((user, index) => (
              <TableRow key={index}>
                <TableCell className="text-base font-bold">{user.username}</TableCell>
                <TableCell className="text-base ">{user.fullName}</TableCell>
                <TableCell className="text-base text-center">
                  {showRole(user, true)}
                </TableCell>
                <TableCell>
                  <div className={cn("flex space-x-2", allowEdit(myRole, user) ? "" : "opacity-50 pointer-events-none")}>
                    <Button onClick={() => handleEdit(user)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    {/* <Button
                      onClick={() => handleConfirmDelete(user)}
                      variant="outline"
                      size="sm"
                    >
                      <TrashIcon />
                    </Button> */}
                  </div>
                </TableCell>
              </TableRow>
            ))}

          </TableBody>
        </Table>
      </div>
      {userSelect && <CreateUpdateUser
        triggerRefresh={triggerRefresh}
        userSelect={userSelect}
        setUserSelect={setUserSelect}
        openCreateUser={openCreateUser}
        setOpenCreateUser={setOpenCreateUser}
        games={games}
        pages={pages}
        apps={apps}
        workspace={workspace}
      />}
      <ConfirmAlert
        title="Remove User"
        description={`Are you sure you want to remove this user?`}
        open={openRemoveUser}
        setOpen={setOpenRemoveUser}
        onConfirm={() => {
          if (userSelect) {
            handleRemoveUser(userSelect);
          }
        }}
        isLoading={isLoading}
      />
    </div>
  );
};
