import { useState, forwardRef, useImperativeHandle } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  CommandDialog,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, validSavedAudiences } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig } from "@/lib/types";
import { ChevronsUpDownIcon, PlusCircleIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getAdsetBudgetVariationCents,
  getCustomAudienceRows,
  removeCampaignAdsetsByAudienceKeys,
} from "./suggestion-import";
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
  limitBudgetAdsetInput: number;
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
  limitBudgetAdsetInput,
}, ref) => {

  // Expose the openModal method to parent components
  useImperativeHandle(ref, () => ({
    openModal: () => {
      setOpen(true);
    }
  }));

  const [savedAudiencesSelected, setSavedAudiencesSelected] = useState<any[]>(dataConfig?.adsetConfig?.savedAudiences ?? []);
  const initialAdsetBudgetCents = getAdsetBudgetVariationCents(dataConfig);
  const [budgetsSelected, setBudgetsSelected] = useState<number[]>(initialAdsetBudgetCents.map((budget: number) => budget / 100));
  const [dailyBudget, setDailyBudget] = useState<number>(0);

  const listBudgets = [5_00, 10_00, 25_00, 50_00, 100_00, 200_00, 300_00, 400_00, 500_00];

  const [openBudgetsSelect, setOpenBudgetsSelect] = useState(false);
  const [openSavedAudiencesSelect, setOpenSavedAudiencesSelect] = useState(false);
  const [optimizationGoal, setOptimizationGoal] = useState<string>("APP_INSTALLS");
  const [removedCustomAudienceKeys, setRemovedCustomAudienceKeys] = useState<string[]>([]);

  const handleAddBudget = () => {
    if (dailyBudget == 0) {
      return;
    }
    const tmp = [...budgetsSelected, dailyBudget].sort((a, b) => {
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
    // setDailyBudget(0)
  }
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
  const handleRemoveCustomAudience = (key: string) => {
    setRemovedCustomAudienceKeys((prev) => Array.from(new Set([...prev, key])));
  };



  const handleUpdate = () => {
    const campaigns = savedAudiencesSelected.length > 0
      ? dataConfig?.campaigns
      : removeCampaignAdsetsByAudienceKeys(
        dataConfig?.campaigns ?? [],
        removedCustomAudienceKeys,
      );
    handleUpdateConfig({
      ...dataConfig,
      campaigns,
      adsetConfig: {
        budgets: budgetsSelected.map(budget => budget * 100),
        savedAudiences: savedAudiencesSelected,
        optimizationGoal,
      },
    });
    setOpen(false);
  };


  const validSave = () =>
    !!(
      ((dataConfig?.budgets.length == 0 && budgetsSelected.length > 0) || dataConfig?.budgets.length > 0) &&
      (savedAudiencesSelected.length || getCustomAudienceRows(dataConfig?.campaigns ?? []).filter((row) => !removedCustomAudienceKeys.includes(row.key)).length)
    );





  const convertedValidSavedAudiences = savedAudiences.map((audience) => {
    const { valid, message } = validSavedAudiences(audience, dataConfig);
    return { ...audience, valid, message };
  });

  // sort games by gamesSelected on top
  const sortedSavedAudiences = convertedValidSavedAudiences.sort((a, b) => {
    // First, prioritize selected audiences
    const aIsSelected = savedAudiencesSelected.some((item) => item.id === a.id);
    const bIsSelected = savedAudiencesSelected.some((item) => item.id === b.id);

    if (aIsSelected && !bIsSelected) {
      return -1;
    }
    if (bIsSelected && !aIsSelected) {
      return 1;
    }

    // Second, prioritize valid audiences
    if (a.valid && !b.valid) {
      return -1;
    }
    if (b.valid && !a.valid) {
      return 1;
    }

    // Then sort by name alphabetically
    return a.name.localeCompare(b.name);
  });
  const customAudienceRows = getCustomAudienceRows(dataConfig?.campaigns ?? [])
    .filter((row) => !removedCustomAudienceKeys.includes(row.key));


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
            <div className="col-span-2 flex gap-2 items-center">
              <div className="relative w-full">
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9,]*"
                  value={
                    dailyBudget === 0 || isNaN(dailyBudget)
                      ? ""
                      : dailyBudget.toLocaleString()
                  }
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    // Remove all non-digit characters except commas
                    const raw: string = e.target.value.replace(/,/g, "");
                    let num: number = parseFloat(raw);
                    if (num > limitBudgetAdsetInput) {
                      num = limitBudgetAdsetInput;
                    }
                    setDailyBudget(isNaN(num) ? 0 : num);
                  }}
                  className="pr-8"
                  aria-label="Daily Budget"
                  placeholder="0"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none select-none">$</span>
              </div>
              <Button
                disabled={dailyBudget === 0 || isNaN(dailyBudget)}
                variant="ghost"
                onClick={handleAddBudget}
                aria-label="Add Budget"
              >
                <PlusCircleIcon />
              </Button>
            </div>

            {false && <Popover open={openBudgetsSelect} onOpenChange={setOpenBudgetsSelect}>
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
                  <ChevronsUpDownIcon className="opacity-50" />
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
            </Popover>}
            <div className={cn("w-full col-start-2 col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", budgetsSelected.length == 0 && "hidden")}>
              {budgetsSelected.length > 0 && (
                <>
                  {budgetsSelected.map((item, indx) => (
                    <Badge key={`${item}-${indx}`} variant="secondary">
                      {formatCurrency(item * 100)}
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

          {/* <div className="grid grid-cols-4 items-start gap-2">
            <Label htmlFor="optimization_goal" className="text-right mt-3">
              Performance goal
            </Label>
            <Tabs defaultValue={"APP_INSTALLS"} onValueChange={(value) => setOptimizationGoal(value)} className="col-span-3 w-full">
              <TabsList className="">
                <TabsTrigger disabled value="APP_INSTALLS">MAI</TabsTrigger>
                <TabsTrigger disabled value="OFFSITE_CONVERSIONS">AEO</TabsTrigger>
                <TabsTrigger disabled value="VALUE">VO</TabsTrigger>
              </TabsList>
              <TabsContent value="APP_INSTALLS" className="text-sm">
                Mobile App Installs
              </TabsContent>
              <TabsContent value="OFFSITE_CONVERSIONS" className="text-sm">App Event Optimization</TabsContent>
              <TabsContent value="VALUE" className="text-sm">Value Optimization</TabsContent>
            </Tabs>
          </div> */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="budgets"
              className={cn("text-right")}
            >
              Saved Audiences
            </Label>

            <Button variant="outline" type="button" onClick={() => setOpenSavedAudiencesSelect(true)} className="col-span-3 w-full text-left">
              <div className="flex w-full items-center gap-2 truncate">
                <SearchIcon className="h-4 w-4 text-gray-500" />
                {savedAudiencesSelected.length > 0
                  ? `${savedAudiencesSelected.length} selected`
                  : "Select saved audiences..."}
              </div>
              <ChevronsUpDownIcon className="opacity-50" />
            </Button>

            <CommandDialog open={openSavedAudiencesSelect} onOpenChange={setOpenSavedAudiencesSelect}>
              <CommandInput placeholder="Filter ad accounts..." autoFocus={true} />
              <CommandList>
                <CommandEmpty>No saved audiences found.</CommandEmpty>
                <CommandGroup>
                  {sortedSavedAudiences.map((audience) => (
                    <CommandItem
                      key={`savedAudiences-${audience.id}`}
                      value={`${audience.name}-${audience.id}`}
                      onSelect={handleSavedAudiencesSelect}
                      className="flex items-center justify-between"
                      disabled={audience.valid === false}
                    >
                      {audience.name} {savedAudiencesSelected.filter(
                        (item) => item.id === audience.id,
                      ).length > 0 && <span>({savedAudiencesSelected.filter(
                        (item) => item.name === audience.name,
                      ).length})</span>}
                      <span className="ml-2 flex items-center justify-end gap-1 flex-nowrap">
                        {audience.valid === false && (
                          <span className="text-red-500 text-xs italic ml-2 whitespace-nowrap">{audience.message}</span>
                        )}
                        {audience.active ? <span className="text-green-500">Active</span> : <span className="text-red-500">Inactive</span>}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </CommandDialog>

            {false && <Popover open={openSavedAudiencesSelect} onOpenChange={setOpenSavedAudiencesSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {savedAudiencesSelected.length > 0
                      ? `${savedAudiencesSelected.length} selected`
                      : "Select saved audiences..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[400px] p-0"
              >
                <Command>
                  <CommandInput placeholder="Filter saved audience..." autoFocus={true} />
                  <CommandList>
                    <CommandEmpty>No saved audience found.</CommandEmpty>

                    <CommandGroup>
                      {sortedSavedAudiences.map((audience: any) => (
                        <CommandItem
                          key={`sortedSavedAudiences-${audience.id}`}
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
            </Popover>}
            <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", savedAudiencesSelected.length == 0 && customAudienceRows.length == 0 && "hidden")}>
              {(savedAudiencesSelected.length > 0 || customAudienceRows.length > 0) && (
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
                  {customAudienceRows.map((row) => (
                    <Badge key={row.key} variant="outline" className="border-dashed border-blue-200 text-blue-600 dark:border-blue-900 dark:text-blue-400">
                      Custom: {row.label}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveCustomAudience(row.key)}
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
              <Button variant="default" disabled={!validSave()}>Save changes</Button>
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
            <Button variant="default" disabled={!validSave()} onClick={handleUpdate}>Save changes</Button>
          )}

        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

ButtonUpdateAdsetModal.displayName = 'ButtonUpdateAdsetModal';
