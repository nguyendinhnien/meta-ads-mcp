"use client";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { DeleteGameMetricInput, GameMetrics, GameMetricsConverted } from "@/lib/types-rule";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CheckIcon, ChevronsUpDownIcon, Trash2Icon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getSelectOptions } from "@/lib/campaign-rules";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { GameMetricsForm } from "./game-metrics-form";
import { FixedSizeList as List } from "react-window";
import { randomGameMetrics } from "@/lib/rule-util";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const VISIBLE_COUNT = 30;
const ITEM_HEIGHT = 35;

export const MetricGamePage = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedApp, setSelectedApp] = useState<string>("");
    const [gameMetrics, setGameMetrics] = useState<GameMetrics>(randomGameMetrics());
    const [appList, setAppList] = useState<string[]>([]);
    const [metricsList, setMetricsList] = useState<GameMetricsConverted[]>([]);
    const [openAppSelect, setOpenAppSelect] = useState(false);
    const [searchValue, setSearchValue] = useState("");
    const { getListAppName, getGameMetricsByGameId, deleteFakeGameMetrics } = useApiRule();
    const isInitialMount = useRef(true);

    // State for delete confirmation dialog and bulk delete
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<GameMetricsConverted | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [bulkDeleteFilters, setBulkDeleteFilters] = useState<DeleteGameMetricInput>({
        report_date: null,
        app_name: null,
        platform: null,
        ip2_country_code: null,
    });

    const filteredApps = searchValue
        ? appList.filter((app) => app.toLowerCase().includes(searchValue.toLowerCase()))
        : appList;

    // Get select values for filter dropdowns
    const selectPlatforms = getSelectOptions("platformsDevice");
    const selectCountries = [{ value: "all", label: "All" }, ...getSelectOptions("countries")];

    const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
        const app = filteredApps[index];
        return (
            <div style={style}>
                <CommandItem
                    key={app}
                    value={app}
                    onSelect={(currentValue) => {
                        setSelectedApp(currentValue === selectedApp ? "" : currentValue);
                        setOpenAppSelect(false);
                    }}
                >
                    <CheckIcon
                      className={cn("mr-2 h-4 w-4", selectedApp === app ? "opacity-100" : "opacity-0")}
                  />
                  {app}
              </CommandItem>
          </div>
      );
  };

    const formatNumber = (num: number | null): string => {
        if (num === null) return "Null";
        if (num === 0) return "0";
        if (num < 0.01) return num.toExponential(2);
        return num.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    useEffect(() => {
        if (isInitialMount.current) {
            const fetchAppList = async () => {
                try {
                    const apps = await getListAppName();
                    if (apps.length > 0) {
                        const appList = apps.map((app) => app.app_name);
                        setAppList(appList);
                    } else {
                        //fake
                        setAppList(["App 1", "App 2", "App 3"]);
                    }
                } catch (error) {
                    toast.error("Failed to fetch app list");
                }
            };
            fetchAppList();
            isInitialMount.current = false;
        }
    }, []);

    const fetchGameMetrics = async () => {
        if (!selectedApp) return;
        try {
            const metrics = await getGameMetricsByGameId(selectedApp);
            setMetricsList(metrics);
        } catch (error) {
            console.error("Failed to fetch game metrics:", error);
            toast.error("Failed to fetch game metrics");
        }
    };

    useEffect(() => {
        fetchGameMetrics();
    }, [selectedApp]);

    const handleOpenModal = () => {
        if (!selectedApp) {
            toast.error("Please select an app first");
            return;
        }
        setGameMetrics((prev) => ({
            ...prev,
            app_name: selectedApp,
        }));
        setIsOpen(true);
    };

    const handleCloseModal = (isReload: boolean) => {
        setIsOpen(false);
        if (isReload) {
            fetchGameMetrics();
        }
    };

    const handleMetricsChange = (newMetrics: GameMetrics) => {
        setGameMetrics(newMetrics);
    };

    const handleDeleteClick = (metric: GameMetricsConverted) => {
        setDeleteTarget(metric);
        setBulkDeleteFilters({
            report_date: metric.report_date,
            app_name: metric.app_name,
            platform: metric.platform,
            ip2_country_code: metric.ip2_country_code,
        });
        setIsDeleteDialogOpen(true);
    };

    const handleBulkDeleteClick = () => {
        setDeleteTarget(null);
        setBulkDeleteFilters({
            report_date: null,
            app_name: selectedApp,
            platform: null,
            ip2_country_code: null,
        });
        setIsDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        setIsDeleting(true);
        try {
            await deleteFakeGameMetrics(bulkDeleteFilters);
            toast.success("Metrics deleted successfully");
            await fetchGameMetrics();
        } catch (error) {
            console.error("Failed to delete metrics:", error);
            toast.error("Failed to delete metrics");
        } finally {
            handleDeleteClose();
        }
    };

    const handleDeleteClose = async () => {
        setIsDeleting(false);
        setDeleteTarget(null);
        setIsDeleteDialogOpen(false);
    };

    return (
        <div className="container mx-auto space-y-6 py-6 pr-6 pl-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Fake Metrics Game</h1>
            </div>
            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                        <div className="flex flex-col gap-2">
                            <Label className="text-sm font-medium">Select App</Label>
                            <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={openAppSelect}
                                        className="w-[200px] justify-between"
                                    >
                                        {selectedApp || "Select an app..."}
                                        <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[200px] p-0">
                                    <Command>
                                        <CommandInput
                                            placeholder="Search app..."
                                            value={searchValue}
                                            onValueChange={setSearchValue}
                                        />
                                        <CommandList>
                                            <CommandEmpty>No app found.</CommandEmpty>
                                            <CommandGroup>
                                                <List
                                                    height={Math.min(
                                                        filteredApps.length * ITEM_HEIGHT,
                                                        VISIBLE_COUNT * ITEM_HEIGHT,
                                                    )}
                                                    itemCount={filteredApps.length}
                                                    itemSize={ITEM_HEIGHT}
                                                    width={200}
                                                >
                                                    {Row}
                                                </List>
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="mt-6 flex gap-2">
                            <Button onClick={handleOpenModal} disabled={!selectedApp}>
                                Fake Metric Game
                            </Button>
                          <Button onClick={handleBulkDeleteClick} variant="destructive" disabled={!selectedApp}>
                              <Trash2Icon /> Bulk Delete
                          </Button>
                      </div>
                  </div>

                  <Dialog open={isOpen} onOpenChange={setIsOpen}>
                      <DialogContent className="max-w-4xl">
                          <DialogHeader>
                              <DialogTitle>Game Metrics</DialogTitle>
                          </DialogHeader>
                          <GameMetricsForm
                              value={gameMetrics}
                              onChange={handleMetricsChange}
                              onClose={handleCloseModal}
                          />
                      </DialogContent>
                  </Dialog>
              </CardContent>
          </Card>

          {metricsList.length > 0 && (
              <Card>
                  <CardContent className="p-6">
                      <div className="mb-4">
                          <h3 className="text-lg font-semibold">Metrics ({metricsList.length} records)</h3>
                      </div>
                      <Table>
                          <TableHeader>
                              <TableRow>
                                  <TableHead className="w-[50px]">Action</TableHead>
                                  <TableHead className="w-[200px] whitespace-nowrap">Date</TableHead>
                                  <TableHead className="whitespace-nowrap">Data Source</TableHead>
                                  <TableHead>App Name</TableHead>
                                  <TableHead>Platform</TableHead>
                                  <TableHead>Country</TableHead>
                                  <TableHead className="text-right">Rev0</TableHead>
                                  <TableHead className="text-right">Rev1</TableHead>
                                  <TableHead className="text-right">Rev3</TableHead>
                                  <TableHead className="text-right">Rev7</TableHead>
                                  <TableHead className="text-right">Rev15</TableHead>
                                  <TableHead className="text-right">Rev30</TableHead>
                                  <TableHead className="text-right">ROAS0</TableHead>
                                  <TableHead className="text-right">ROAS1</TableHead>
                                  <TableHead className="text-right">ROAS3</TableHead>
                                  <TableHead className="text-right">ROAS7</TableHead>
                                  <TableHead className="text-right">ROAS15</TableHead>
                                  <TableHead className="text-right">ROAS30</TableHead>
                                  <TableHead className="text-right">CV0</TableHead>
                                  <TableHead className="text-right">CV1</TableHead>
                                  <TableHead className="text-right">CV3</TableHead>
                                  <TableHead className="text-right">CV7</TableHead>
                                  <TableHead className="text-right">CV15</TableHead>
                                  <TableHead className="text-right">CV30</TableHead>
                                  <TableHead className="text-right">RR1</TableHead>
                                  <TableHead className="text-right">RR3</TableHead>
                                  <TableHead className="text-right">RR7</TableHead>
                                  <TableHead className="text-right">RR15</TableHead>
                                  <TableHead className="text-right">RR30</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {metricsList.map((metric, index) => (
                                  <TableRow key={index}>
                                      <TableCell>
                                          <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleDeleteClick(metric)}
                                              className="text-red-500 hover:bg-red-50 hover:text-red-700"
                                          >
                                              <Trash2Icon />
                                          </Button>
                                      </TableCell>
                                      <TableCell className="w-[200px] whitespace-nowrap">
                                          {metric.report_date}
                                      </TableCell>
                        <TableCell className="whitespace-nowrap">{metric.data_source}</TableCell>
                        <TableCell>{metric.app_name}</TableCell>
                        <TableCell>{metric.platform}</TableCell>
                        <TableCell>{metric.ip2_country_code}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev0)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev1)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev3)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev7)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev15)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rev30)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas0)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas1)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas3)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas7)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas15)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.roas30)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv0)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv1)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv3)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv7)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv15)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.cv30)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rr1)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rr3)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rr7)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rr15)}</TableCell>
                        <TableCell className="text-right">{formatNumber(metric.rr30)}</TableCell>
                    </TableRow>
                ))}
                          </TableBody>
                      </Table>
                  </CardContent>
              </Card>
          )}

          {/* Delete Confirmation Dialog */}
          <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <AlertDialogContent>
                  <AlertDialogHeader>
                      <AlertDialogTitle>Delete Metric</AlertDialogTitle>
                      <AlertDialogDescription>
                          Are you sure you want to delete this metric record? This action cannot be undone.
                      </AlertDialogDescription>
                  </AlertDialogHeader>

                  {deleteTarget ? (
                      <>
                          <div className="mt-4 space-y-1">
                              <div className="flex items-center gap-2">
                                    <Label className="font-semibold">Date: </Label>
                                  {deleteTarget.report_date}
                              </div>
                              <div className="flex items-center gap-2">
                                    <Label className="font-semibold">App: </Label>
                                  {deleteTarget.app_name}
                              </div>
                              <div className="flex items-center gap-2">
                                    <Label className="font-semibold">Platform: </Label>
                                  {deleteTarget.platform}
                              </div>
                              <div className="flex items-center gap-2">
                                    <Label className="font-semibold">Country: </Label>
                                  {deleteTarget.ip2_country_code}
                              </div>
                          </div>
                      </>
                  ) : (
                      <>
                          {/* Bulk Delete Filters */}
                          <div className="mt-4 space-y-3">
                              <div className="flex items-center gap-2">
                                        <Label className="mb-1 block font-semibold">App: </Label>
                                  {bulkDeleteFilters.app_name}
                              </div>
                              <div className="flex items-center gap-2">
                                        <Label className="mb-1 block font-semibold">Platform: </Label>
                                  <Select
                                      value={bulkDeleteFilters.platform || ""}
                                      onValueChange={(value) =>
                                          setBulkDeleteFilters((prev) => {
                          if (value.toLowerCase() === "all" || value === "" || value === "*") {
                              return { ...prev, platform: null };
                          }
                          return {
                              ...prev,
                              platform: value || null,
                          };
                      })
                                          }
                                      >
                                          <SelectTrigger className="w-full">
                                              <SelectValue placeholder="All Platform" />
                                          </SelectTrigger>
                                          <SelectContent>
                                              {selectPlatforms.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                              {option.label}
                          </SelectItem>
                      ))}
                                          </SelectContent>
                                      </Select>
                                  </div>

                                  <div className="flex items-center gap-2">
                                        <Label className="mb-1 block font-semibold">Country: </Label>
                                      <Select
                                          value={bulkDeleteFilters.ip2_country_code || ""}
                                          onValueChange={(value) =>
                                              setBulkDeleteFilters((prev) => {
                          if (value.toLowerCase() === "all" || value === "" || value === "*") {
                              return {
                                  ...prev,
                                  ip2_country_code: null,
                              };
                          }
                          return {
                              ...prev,
                              ip2_country_code: value || null,
                          };
                      })
                                          }
                                      >
                                          <SelectTrigger className="w-full">
                                              <SelectValue placeholder="All Country" />
                                          </SelectTrigger>
                                          <SelectContent>
                                              {selectCountries.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                              {option.label}
                          </SelectItem>
                      ))}
                                      </SelectContent>
                                  </Select>
                              </div>
                          </div>
                      </>
                  )}
                  <AlertDialogFooter>
                      <AlertDialogCancel onClick={handleDeleteClose} disabled={isDeleting}>
                          Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                          onClick={handleDeleteConfirm}
                          disabled={isDeleting}
                          className="bg-red-600 hover:bg-red-700"
                      >
                          {isDeleting ? "Deleting..." : "Delete"}
                      </AlertDialogAction>
                  </AlertDialogFooter>
              </AlertDialogContent>
          </AlertDialog>
      </div>
  );
};
