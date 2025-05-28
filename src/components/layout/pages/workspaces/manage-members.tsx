"use client";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UserConfig, WorkspaceConfig } from "@/lib/types";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, getRoleDisplayName } from "@/lib/utils";

interface ManageMembersProps {
  role: string;
  workspace: WorkspaceConfig;
  users: UserConfig[];
  handleAssignUser: (role: string, workspaceCode: string, userCode: string) => void;
}

export const ManageMembers = ({ role, workspace, users, handleAssignUser }: ManageMembersProps) => {

  const totalMembers = workspace.members.filter((m) => m.role === role).length;

  // Utility function to get display name for a role


  const nameRole = getRoleDisplayName(role);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn("w-[140px] justify-between", false && "text-muted-foreground")}
        >
          {totalMembers} {nameRole}{totalMembers > 1 ? "s" : ""}
          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search member..." />
          <CommandList>
            <CommandEmpty>No member found.</CommandEmpty>
            <CommandGroup>
              {users.map((user) => (
                <CommandItem
                  value={user.username}
                  key={user.userCode}
                  onSelect={() => handleAssignUser(workspace.workspaceCode, user.userCode, role)}
                >
                  {user.username}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      workspace.members.find((m) => m.role === role && m.userCode === user.userCode)
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
