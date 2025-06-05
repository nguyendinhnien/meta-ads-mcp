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

interface TypeSelectorProps extends PopoverProps {
}

export function TypeSelector({
  ...props
}: TypeSelectorProps) {
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("");
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));

  const type = params.get("type") ?? "";


  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    setSelectedType(type);
  }, [type]);

  const handleChangeTypeLocal = (type: string) => () => {
    setSelectedType(type);
    setOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("type", type);
    window.history.pushState({}, "", url.toString());
  };
  const handleClear = () => {
    setSelectedType("");
    setOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.delete("type");
    window.history.pushState({}, "", url.toString());
  };

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a type..."
          aria-expanded={open}
          className="flex gap-2 justify-start items-center md:max-w-[100px] lg:max-w-[300px]"
        >
          <span className="w-[80px]">
            {selectedType
              ? `${selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}`
              : "All types"}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          {/* <CommandInput placeholder="Search types..." /> */}
          <CommandList>
            <CommandEmpty>No type found.</CommandEmpty>
            <CommandGroup heading="Types">
              <CommandItem onSelect={handleClear}>
                All types
                <CheckIcon className={cn("ml-auto", !selectedType ? "opacity-100" : "opacity-0")} />
              </CommandItem>
              {["campaign", "adset", "ad"].map((type) => (
                <CommandItem key={type} onSelect={handleChangeTypeLocal(type)}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}{" "}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedType === type ? "opacity-100" : "opacity-0",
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
