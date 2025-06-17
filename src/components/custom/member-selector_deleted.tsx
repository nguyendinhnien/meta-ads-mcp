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
}

export function MemberSelector({
  members,
  ...props
}: MemberSelectorProps) {
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserConfig | null>(null
  );
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));

  const member = params.get("member") ?? "";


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

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className="flex gap-2 justify-between md:max-w-[100px] lg:max-w-[300px]"
        >
          <span className="w-[120px] truncate">
            {selectedUser
              ? `${selectedUser.username}`
              : "All users"}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search members..." />
          <CommandList>
            <CommandEmpty>No user found.</CommandEmpty>
            <CommandGroup heading="Users">
              <CommandItem onSelect={handleClear}>
                All users
                <CheckIcon className={cn("ml-auto", !selectedUser ? "opacity-100" : "opacity-0")} />
              </CommandItem>
              {members.map((user) => (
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
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
