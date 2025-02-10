import { useState } from "react";

import { SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AppConfig, CountryConfig } from "@/lib/types";
import { Check, ChevronsUpDown } from "lucide-react";

export const ButtonUpdateAdset = ({
  adset,
  handleData,
}: {
  adset: any;
  handleData: (adset: any) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(adset.name);
  const [viewAdset, setViewAdset] = useState(adset);

  const handleUpdate = () => {
    const viewAdset = updateViewAdset();

    handleData(viewAdset);
    setOpen(false);
  };

  const updateViewAdset = () => {
    const newAdset = {
      ...viewAdset,
      name
    };
    setViewAdset(newAdset);

    return newAdset;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost">
          <SettingsIcon />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-[425px] max-w-[425px]"
        onInteractOutside={(e) => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Adset Settings</DialogTitle>
          <DialogDescription>
            {/* Make changes to your adset here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor="adset_name" className="text-right">
              Adset Name
            </Label>
            <Input
              id="name"
              defaultValue={viewAdset.name}
              className="col-span-2"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor="daily_budget" className="text-right">
              Daily Budget
            </Label>
            <Input
              type="number"
              id="daily_budget"
              defaultValue={viewAdset.daily_budget/100}
              onChange={(e) =>
                setViewAdset({
                  ...viewAdset,
                  daily_budget: parseFloat(e.target.value)*100,
                })
              }
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
