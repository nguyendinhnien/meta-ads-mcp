import { use, useEffect, useState, forwardRef, useImperativeHandle } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig } from "@/lib/types";
import { Check, ChevronsUpDown, EditIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { format } from "path";

export interface ButtonUpdateAdsetModalRef {
  openModal: (open: boolean) => void;
}

interface ButtonUpdateAdsetModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  apps: AppConfig[];
  pages: PageConfig[];
  countries: CountryConfig[];
  games: GameConfig[];
  dataConfig: any;
  handleUpdateConfig: (dataConfig: any) => void;
  savedAudiences: any[];
}

export const ButtonUpdateAdsetModal = forwardRef<ButtonUpdateAdsetModalRef, ButtonUpdateAdsetModalProps>(({
  open,
  setOpen,
  apps,
  pages,
  countries,
  games,
  dataConfig,
  handleUpdateConfig,
  savedAudiences,
}, ref) => {

  // Expose the openModal method to parent components
  useImperativeHandle(ref, () => ({
    openModal: () => {
      setOpen(true);
    }
  }));

  const [savedAudiencesSelected, setSavedAudiencesSelected] = useState<any[]>(dataConfig?.adsetConfig?.savedAudiences ?? []);
  const [budgetsSelected, setBudgetsSelected] = useState<number[]>(dataConfig?.adsetConfig?.budgets ?? []);

  const listBudgets = [5, 10, 25, 50, 100, 200, 300, 400, 500];

  const [openBudgetsSelect, setOpenBudgetsSelect] = useState(false);
  const [openSavedAudiencesSelect, setOpenSavedAudiencesSelect] = useState(false);

  const handleBudgetsSelect = (currentValue: string) => {
    const savedBudget = listBudgets.find(
      (budget: number) =>
        budget.toString() === currentValue,
    );
    if (savedBudget) {

      const tmp = [...budgetsSelected, savedBudget].sort((a, b) => {
        if (a < b) {
          return -1;
        }
        if (a > b) {
          return 1;
        }
        return 0;
      }
      );
      setBudgetsSelected(tmp);
    }
  };
  const handleSavedAudiencesSelect = (currentValue: string) => {
    const savedAudience = savedAudiences.find(
      (audience) =>
        `${audience.name}-${audience.id}` === currentValue,
    );
    if (savedAudience) {
      const tmp = [...savedAudiencesSelected, savedAudience].sort((a, b) => {
        if (a.name < b.name) {
          return -1;
        }
        if (a.name > b.name) {
          return 1;
        }
        return 0;
      });
      setSavedAudiencesSelected(tmp);
    }
  };

  const handleRemoveBudget = (indx: number) => {
    const updatedBudgets = budgetsSelected.filter(
      (item, index) => index !== indx,
    );
    setBudgetsSelected(updatedBudgets);
  };
  const handleRemoveSavedAudience = (indx: number) => {
    const updatedSavedAudiences = savedAudiencesSelected.filter(
      (item, index) => index !== indx,
    );
    setSavedAudiencesSelected(updatedSavedAudiences);
  };

  // sort games by gamesSelected on top
  const sortedSavedAudiences = savedAudiences.sort((a, b) => {
    if (savedAudiencesSelected.some((item) => item.id === a.id)) {
      return -1;
    }
    if (savedAudiencesSelected.some((item) => item.id === b.id)) {
      return 1;
    }
    return 0;
  });


  const handleUpdate = () => {
    handleUpdateConfig({
      ...dataConfig,
      adsetConfig: {
        budgets: budgetsSelected,
        savedAudiences: savedAudiencesSelected,
      },
    });
    setOpen(false);
  };


  const validSave = () =>
    !!(
      ((dataConfig?.budgets.length == 0 && budgetsSelected.length > 0) || dataConfig?.budgets.length > 0) &&
      savedAudiencesSelected.length
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={(e) => {
          e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Adset Variations</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className={cn("grid grid-cols-4 items-center gap-4", dataConfig?.budgets.length > 0 && "hidden")} >
            <Label
              htmlFor="budgets"
              className={cn("text-right")}
            >
              Budgets
            </Label>

            <Popover open={openBudgetsSelect} onOpenChange={setOpenBudgetsSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {/* {savedCampaignSelected
                          ? `${savedCampaignSelected.campaignName}`
                          : "Choose campaigns"} */}
                    {budgetsSelected.length > 0
                      ? `${budgetsSelected.length} selected`
                      : "Select budgets..."}
                  </div>
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[400px] p-0"
              >
                <Command>
                  <CommandList>
                    <CommandEmpty>No budget found.</CommandEmpty>

                    <CommandGroup>
                      {listBudgets.map((budget: number) => (
                        <CommandItem
                          key={budget}
                          value={budget.toString()}
                          onSelect={handleBudgetsSelect}
                        >
                          {formatCurrency(budget)} {budgetsSelected.filter(
                            (item) => item === budget,
                          ).length > 0 && <span>({budgetsSelected.filter(
                            (item) => item === budget,
                          ).length})</span>}

                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div className={cn("w-full col-start-2 col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", budgetsSelected.length == 0 && "hidden")}>
              {budgetsSelected.length > 0 && (
                <>
                  {budgetsSelected.map((item, indx) => (
                    <Badge key={`${item}-${indx}`} variant="secondary">
                      {formatCurrency(item)}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveBudget(indx)}
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="budgets"
              className={cn("text-right")}
            >
              Saved Audiences
            </Label>

            <Popover open={openSavedAudiencesSelect} onOpenChange={setOpenSavedAudiencesSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {savedAudiencesSelected.length > 0
                      ? `${savedAudiencesSelected.length} selected`
                      : "Select saved audiences..."}
                  </div>
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[400px] p-0"
              >
                <Command>
                  <CommandList>
                    <CommandEmpty>No saved audience found.</CommandEmpty>

                    <CommandGroup>
                      {sortedSavedAudiences.map((audience: any) => (
                        <CommandItem
                          key={audience.id}
                          value={`${audience.name}-${audience.id}`}
                          onSelect={handleSavedAudiencesSelect}
                        >
                          {audience.name} {savedAudiencesSelected.filter(
                            (item) => item.id === audience.id,
                          ).length > 0 && <span>({savedAudiencesSelected.filter(
                            (item) => item.name === audience.name,
                          ).length})</span>}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", savedAudiencesSelected.length == 0 && "hidden")}>
              {savedAudiencesSelected.length > 0 && (
                <>
                  {savedAudiencesSelected.map((item, indx) => (
                    <Badge key={`${item.id}-${indx}`} variant="secondary">
                      {item.name}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveSavedAudience(indx)}
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </>
              )}
            </div>
          </div>

          <Separator className="my-2" />

        </div>
        <DialogFooter>
          {dataConfig?.adsetConfig?.savedAudiences?.length > 0 ? (<AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={!validSave()}>Save changes</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will update the campaigns with the new configuration.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleUpdate}>Confirm</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>) : (
            <Button variant="outline" disabled={!validSave()} onClick={handleUpdate}>Save changes</Button>
          )}

        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

ButtonUpdateAdsetModal.displayName = 'ButtonUpdateAdsetModal';

