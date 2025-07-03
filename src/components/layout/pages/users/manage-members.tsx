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
import { cn } from "@/lib/utils";

interface ManageMembersProps {
  workspace: WorkspaceConfig;
  users: UserConfig[];
  handleAssignUser: (workspaceCode: string, userCode: string) => void;
}

export const ManageMembers = ({ workspace, users, handleAssignUser }: ManageMembersProps) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn("w-[120px] justify-between", false && "text-muted-foreground")}
        >
          {workspace.totalMembers} member{workspace.totalMembers > 1 ? "s" : ""}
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
                  onSelect={() => handleAssignUser(workspace.workspaceCode, user.userCode)}
                >
                  {user.username}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      workspace.members.find((m) => m.userCode === user.userCode)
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
