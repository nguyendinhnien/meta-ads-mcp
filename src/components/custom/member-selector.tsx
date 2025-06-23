"use client";

import { PopoverProps } from "@radix-ui/react-popover";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useState, useEffect } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { UserConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSearchParams } from "next/navigation";

interface MemberSelectorProps extends PopoverProps {
  members?: UserConfig[];
  type?: "approver" | "operator" | "all";
  isActive?: boolean;
}

export function MemberSelector({
  members,
  type = "all",
  isActive = false,
  ...props
}: MemberSelectorProps) {
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserConfig | null>(null
  );
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));

  const member = params.get(type == 'all' ? 'member' : type) ?? "";


  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    if (!members || members.length === 0) {
      setSelectedUser(null);
      return;
    }
    if (member) {
      const user = members.find((u) => u.username === member) ?? null;
      setSelectedUser(user);
    } else {
      setSelectedUser(null);
    }

  }, [member, members]);

  const handleChangeUserLocal = (user: UserConfig) => () => {
    setSelectedUser(user);
    setOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("member", user.username);
    window.history.pushState({}, "", url.toString());
  };
  const handleClear = () => {
    setSelectedUser(null);
    setOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.delete("member");
    window.history.pushState({}, "", url.toString());
  };

  if (!members || members.length === 0) return null;
  const filteredMembers = members.filter((user) => ((type === "operator" && user.role === type) || (type !== "operator" && user.role !== type)));

  const name = type === "operator" ? "operators" : (type === "approver" ? "approvers" : "members");

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className={cn("flex gap-2 justify-between md:max-w-[100px] lg:max-w-[300px]", isActive ? "bg-white dark:bg-slate-800" : "")}
        >
          <span className="w-[90px] truncate">
            {selectedUser
              ? `${selectedUser.username}`
              : `All ${name}`}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search members..." />
          {type == 'all' ? <CommandList>
            <CommandEmpty>No user found.</CommandEmpty>
            <CommandItem onSelect={handleClear}>
              {`All ${name}`}
              <CheckIcon className={cn("ml-auto", !selectedUser ? "opacity-100" : "opacity-0")} />
            </CommandItem>
            <CommandGroup heading="Operators">
              {members.filter((user) => user.role === "operator").map((user) => (
                <CommandItem key={user.userCode} onSelect={handleChangeUserLocal(user)}>
                  {user.username}{" "}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedUser?.userCode === user.userCode ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Approvers">
              {members.filter((user) => user.role.includes("approver")).map((user) => (
                <CommandItem key={user.userCode} onSelect={handleChangeUserLocal(user)}>
                  {user.username}{" "}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedUser?.userCode === user.userCode ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList> : <CommandList>
            <CommandEmpty>No user found.</CommandEmpty>
            <CommandGroup heading="Users">
              <CommandItem onSelect={handleClear}>
                {`All ${name}`}
                <CheckIcon className={cn("ml-auto", !selectedUser ? "opacity-100" : "opacity-0")} />
              </CommandItem>
              {filteredMembers.map((user) => (
                <CommandItem key={user.userCode} onSelect={handleChangeUserLocal(user)}>
                  {user.username}{" "}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedUser?.userCode === user.userCode ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
