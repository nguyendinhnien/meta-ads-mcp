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
import { PageConfig, UserConfig, WorkspaceConfig } from "@/lib/types";
import { ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ManageWorkspacesProps {
  page: PageConfig;
  workspaces: WorkspaceConfig[];
  handleAssignWorkspace: (workspaceCode: string, userCode: string) => void;
}

export const ManageWorkspaces = ({ page, workspaces, handleAssignWorkspace }: ManageWorkspacesProps) => {

  // const totalWorkspaces = workspaces.filter((m) => m.role === role).length;
  const totalWorkspaces = 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn("w-[120px] justify-between", false && "text-muted-foreground")}
        >
          {totalWorkspaces} workspace{totalWorkspaces > 1 ? "s" : ""}
          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search workspace..." />
          <CommandList>
            <CommandEmpty>No workspace found.</CommandEmpty>
            <CommandGroup>
              {workspaces.map((workspace) => (
                <CommandItem
                  value={workspace.workspaceCode}
                  key={workspace.workspaceCode}
                  onSelect={() => handleAssignWorkspace(workspace.workspaceCode, workspace.workspaceCode)}
                >
                  {workspace.name}
                  {/* <Check
                    className={cn(
                      "ml-auto",
                      page.workspaces.find((m) => m.workspaceCode === workspace.workspaceCode)
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  /> */}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
