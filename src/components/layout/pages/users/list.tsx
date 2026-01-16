"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { EditIcon, TrashIcon, Users2Icon } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import ConfirmAlert from "@/components/custom/confirm-alert";
import { useKeys } from "@/providers/keys-provider";
import { CreateUpdateUser } from "./create-update";
import { cn, collectLog } from "@/lib/utils";
import { useApiUser } from "@/lib/hooks/use-api-user";
import { UserConfig } from "@/lib/types";
import { ManageMembers } from "./manage-members";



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

  const params = useSearchParams();

  // Memoize params to prevent recreating on every render
  const page = useMemo(() => parseInt(params.get("page") ?? "1"), [params]);
  const search = useMemo(() => params.get("search") ?? "", [params]);
  const from = useMemo(() => params.get("from") ?? "", [params]);
  const to = useMemo(() => params.get("to") ?? "", [params]);

  const userInfo = keys.userInfo;
  // Memoize arrays to prevent creating new references on every render
  const games = useMemo(() => keys?.games ?? [], [keys?.games]);
  const pages = useMemo(() => keys?.pages ?? [], [keys?.pages]);
  const apps = useMemo(() => keys?.apps ?? [], [keys?.apps]);
  const [users, setUsers] = useState<UserConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreateUser, setOpenCreateUser] = useState<boolean>(false);
  const [openDeleteUser, setOpenDeleteUser] = useState<boolean>(false);
  const [userSelect, setUserSelect] = useState<UserConfig | undefined>();

  // Memoize event handlers with useCallback for stable references
  const handleEdit = useCallback((user: UserConfig) => {
    setUserSelect(user);
    setOpenCreateUser(true);
  }, []);

  const handleConfirmDelete = useCallback((user: UserConfig) => {
    setUserSelect(user);
    setOpenDeleteUser(true);
  }, []);

  const handleDeleteUser = useCallback(async (user: UserConfig) => {
    // delete user via api
    /* setOpenDeleteUser(false);
    const payload = {
      userCode: user.userCode,
    };

    // Update user name
    const response = await deleteUser({
      ...payload,
    });
    if (response.result !== "success") {
      toast.error("Failed to update user");
    } else {
      toast.success("Updated user successfully");
      setOpenCreateUser(false);
      triggerRefresh();
    } */
  }, []);

  useEffect(() => {
    // Early return if required data is not available
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getUsers({
        page,
        search,
        from,
        to,
      });

      // Type guard to check if responseData has error or is missing data
      if (!responseData || 'error' in responseData || !('users' in responseData)) {
        if (responseData && 'error' in responseData) {
          toast.error(responseData.error || "Failed to fetch users");
        }
        setUsers([]);
        setTotalPages(0);
        return;
      }

      // Now TypeScript knows responseData has users and totalPages
      const users = responseData.users ?? [];
      const totalPages = responseData.totalPages ?? 0;

      setUsers(users);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    /* collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_WORKSPACE",
    }); */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rand, page, search, from, to]);

  const handlePage = useCallback((e: React.MouseEvent, type: string) => {
    e.preventDefault();
    const newPage = type === "next" ? page + 1 : page - 1;
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  }, [page]);

  const handleSaveUser = useCallback(async (user: UserConfig) => {
    console.log(user);
  }, []);

  const handleActive = useCallback(async (checked: boolean, userCode: string) => {
    const payload = {
      userCode,
      isActive: checked,
    };
    const response = await updateUser(payload);
    if (response.result !== "success") {
      toast.error("Failed to update user");
    } else {
      triggerRefresh();
    }
  }, [updateUser, triggerRefresh]);

  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-screen flex-1 flex-row gap-4 rounded-xl md:min-h-min">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-17.5"></TableHead>
              <TableHead className="w-37.5">Domain</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="w-25 text-center">Games</TableHead>
              <TableHead className="w-37.5 text-center"></TableHead>
              {/* <TableHead className="w-37.5 text-center"></TableHead> */}
              <TableHead className="w-15"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError ? (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            ) : null}
            {isLoading && users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : null}

            {!isLoading && users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            ) : null}

            {users.map((user) => (
              <TableRow key={user.userCode}>
                <TableCell>
                  <Switch
                    disabled={user.userCode === userInfo?.userCode}
                    checked={user.isActive}
                    onCheckedChange={(checked) => handleActive(checked, user.userCode)}
                  />
                </TableCell>

                <TableCell className="text-base font-bold">{user.username}</TableCell>
                <TableCell className="text-base font-bold">{user.fullName}</TableCell>
                <TableCell className="text-base font-bold text-center">{user.permission.admin ? "All" : user.manageGames?.length ?? 0}</TableCell>
                <TableCell className="text-center text-base">
                  <Badge variant={user.permission.admin ? "default" : "secondary"}>
                    {user.permission.admin ? "Admin" : "Member"}
                  </Badge>
                </TableCell>
                {/* <TableCell className="text-center text-base">
                  <ManageMembers handleAssignUser={handleAssignUser} users={users} user={user} />
                </TableCell> */}
                <TableCell>
                  <div className="flex space-x-2">
                    <Button disabled={isLoading} onClick={() => handleEdit(user)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                    <Button
                      disabled
                      onClick={() => handleConfirmDelete(user)}
                      variant="outline"
                      size="sm"
                    >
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
                        className={cn(page === 1 ? "disabled" : "")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page ? "disabled" : "")}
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
      <CreateUpdateUser
        triggerRefresh={triggerRefresh}
        userSelect={userSelect}
        setUserSelect={setUserSelect}
        openCreateUser={openCreateUser}
        setOpenCreateUser={setOpenCreateUser}
        games={games}
        pages={pages}
        apps={apps}
      />
      <ConfirmAlert
        title="Delete User"
        description={`Are you sure you want to delete this user "${userSelect?.username}"?`}
        open={openDeleteUser}
        setOpen={setOpenDeleteUser}
        onConfirm={() => {
          if (userSelect) {
            handleDeleteUser(userSelect);
          }
        }}
        isLoading={isLoading}
      />
    </div>
  );
};
