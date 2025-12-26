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
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const userInfo = keys.userInfo;
  const games = keys?.games ?? [];
  const pages = keys?.pages ?? [];
  const apps = keys?.apps ?? [];

  const [userSelect, setUserSelect] = useState<UserConfig | undefined>();
  const [users, setUsers] = useState<UserConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  const [openCreateUser, setOpenCreateUser] = useState<boolean>(false);
  const [openDeleteUser, setOpenDeleteUser] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (user: UserConfig) => {
    setUserSelect(user);
    setOpenCreateUser(true);
  };
  const handleConfirmDelete = (user: UserConfig) => {
    setUserSelect(user);
    setOpenDeleteUser(true);
  };
  const handleDeleteUser = async (user: UserConfig) => {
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
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getUsers({
        page,
        search,
        from,
        to,
      });
      const users = responseData?.users ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* users.sort((a: UserConfig, b: UserConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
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
              <TableHead className="w-[150px]">Domain</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="w-[100px] text-center">Games</TableHead>
              <TableHead className="w-[150px] text-center"></TableHead>
              {/* <TableHead className="w-[150px] text-center"></TableHead> */}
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
            {isLoading && users.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && users.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {users.map((user, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Switch
                    disabled={user.userCode == userInfo?.userCode}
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
