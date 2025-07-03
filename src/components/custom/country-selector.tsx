"use client";

import { PopoverProps } from "@radix-ui/react-popover";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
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
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import { Button } from "@/components/ui/button";
import { CountryConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CountrySelectorProps extends PopoverProps {
  countries?: CountryConfig[];
  handleChangeCountry: (countryId: string) => void;
  defaultCountry: string;
  isActive?: boolean;
}

export function CountrySelector({
  countries,
  handleChangeCountry,
  defaultCountry,
  isActive = false,
  ...props
}: CountrySelectorProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedCountry, setSelectedCountry] = React.useState<CountryConfig | undefined>(
    countries?.find((account) => account.code === defaultCountry),
  );

  React.useEffect(() => {
    if (!countries || countries.length === 0) {
      setSelectedCountry(undefined);
      return;
    }
    if (defaultCountry) {
      setSelectedCountry(countries.find((country) => country.code.toUpperCase() === defaultCountry));
    } else {
      setSelectedCountry(undefined);
    }
  }, [defaultCountry, countries]);

  const handleChangeCountryLocal = (country: CountryConfig) => () => {
    handleChangeCountry(country.code);
    setSelectedCountry(country);
    setOpen(false);
  };
  const handleClear = () => {
    handleChangeCountry("");
    setSelectedCountry(undefined);
    setOpen(false);
  };

  if (!countries || countries.length === 0) return null;

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className={cn("flex-1 justify-between md:max-w-[100px] lg:max-w-[300px]", isActive ? "bg-white dark:bg-slate-800" : "")}
        >
          <span className="w-[90px] truncate">
            {selectedCountry
              ? `${selectedCountry.code != "gl" ? getUnicodeFlagIcon(selectedCountry.code.toUpperCase()) : ""} ${selectedCountry.name}`
              : "All countries"}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search countries..." />
          <CommandList>
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup heading="Countries">
              <CommandItem onSelect={handleClear}>
                All countries
                <CheckIcon className={cn("ml-auto", !selectedCountry ? "opacity-100" : "opacity-0")} />
              </CommandItem>
              {countries.map((country) => (
                <CommandItem key={country.code} onSelect={handleChangeCountryLocal(country)}>
                  {country.code.toUpperCase()} - {country.name}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedCountry?.code === country.code ? "opacity-100" : "opacity-0",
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
