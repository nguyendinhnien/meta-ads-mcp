"use client";

import { PopoverProps } from "@radix-ui/react-popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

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
import { cn } from "@/lib/utils";

interface AdAccount {
  id: string;
  name: string;
}

interface AdAccountSelectorProps extends PopoverProps {
  adAccounts: AdAccount[];
  handleChangeAdAccount: (adAccountId: string) => void;
  defaultAdAccountId: string;
}

export function AccountSelector({
  adAccounts,
  handleChangeAdAccount,
  defaultAdAccountId,
  ...props
}: AdAccountSelectorProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedAdAccount, setSelectedAdAccount] = React.useState<AdAccount>(
    adAccounts.find((account) => account.id === defaultAdAccountId) || adAccounts[0],
  );

  const handleChangeAdAccountLocal = (adAccount: AdAccount) => () => {
    handleChangeAdAccount(adAccount.id);
    setSelectedAdAccount(adAccount);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className="flex-1 justify-between md:max-w-[200px] lg:max-w-[300px]"
        >
          <span className="w-[200px] truncate">
            {selectedAdAccount
              ? `${selectedAdAccount.name} (${selectedAdAccount.id})`
              : "Load a account..."}
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput placeholder="Search accounts..." />
          <CommandList>
            <CommandEmpty>No accounts found.</CommandEmpty>
            <CommandGroup heading="Ad Accounts">
              {adAccounts.map((adAccount) => (
                <CommandItem key={adAccount.id} onSelect={handleChangeAdAccountLocal(adAccount)}>
                  {adAccount.name} ({adAccount.id})
                  <Check
                    className={cn(
                      "ml-auto",
                      selectedAdAccount?.id === adAccount.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
            {/* <CommandGroup className="pt-0">
              <CommandItem onSelect={() => router.push("/examples")}>More examples</CommandItem>
            </CommandGroup> */}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
