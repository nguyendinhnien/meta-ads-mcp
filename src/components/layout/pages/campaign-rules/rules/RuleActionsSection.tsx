"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateRuleConst } from "@/constants/rules-constants";
import { RuleAction, RuleCreateInput } from "@/lib/types-rule";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { FixedSizeList as List } from "react-window";

type UpdateActionParam = <K extends keyof Omit<RuleAction, 'value'> | 'param' | 'params'>(index: number, field: K, value: any, paramKey?: string) => void;

interface RuleActionsSectionProps {
  appList: string[];
  formData: RuleCreateInput;
  handleAddAction: () => void;
  handleRemoveAction: (index: number) => void;
  updateAction: UpdateActionParam;
  validationErrors?: Record<string, string>;
  mode?: "create" | "edit" | "clone";
}

const advancedParamKeys: string[] = [
  'cap', 'floor', 'limit_change_percentage', 'limit_change_value'
];

const VISIBLE_COUNT = 30;
const ITEM_HEIGHT = 35;

const PLATFORMS = [
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
];

export default function RuleActionsSection({
  appList,
  formData,
  handleAddAction,
  handleRemoveAction,
  updateAction,
  validationErrors,
  mode,
}: RuleActionsSectionProps) {
  const [openAppSelect, setOpenAppSelect] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");

  const isSwitchBudgetFormat = formData.format === "switch_budget";
  const budgetActionTypes = ["increase_budget", "decrease_budget", "set_budget", "rebalance_budget"];
  const showValueInput = (type: string) => budgetActionTypes.includes(type);
  const showFrequency = (type: string) => false;
  const showUnitSelector = (type: string) => ["increase_budget", "decrease_budget", "rebalance_budget"].includes(type);
  const showAdvancedParams = (type: string) => ["increase_budget", "decrease_budget", "rebalance_budget"].includes(type);

  const getParams = useCallback((action: RuleAction): Record<string, any> | null => {
    return (typeof action.params === 'object' && action.params !== null) ? action.params : null;
  }, []);

  const getParamValue = useCallback((action: RuleAction, key: string, defaultValue: any = '') => {
    const params = getParams(action);
    if (key === 'value' && params && params['method'] === 'shift') {
      return 100;
    }
    return params?.[key] ?? defaultValue;
  }, [getParams]);

  const isProductMetric = (metric: string) => {
    return CreateRuleConst.metrics.some(group =>
      group.label === "Product" &&
      group.options.some(option => option.value === metric)
    );
  };

  const splitGameValue = (game: string | null) => {
    if (!game) return { gameId: "", platform: "", country: "" };
    const [gameId, platform, country] = game.split("|");
    return {
      gameId: gameId || "",
      platform: platform || "",
      country: country || ""
    };
  };

  const updateGameValue = (action: RuleAction, index: number, field: "gameId" | "platform" | "country", value: string) => {
    const currentGame = getParamValue(action, 'dst_split_sort', {}).game || null;
    const { gameId, platform, country } = splitGameValue(currentGame);

    const newGameValue = {
      gameId: field === "gameId" ? value : gameId,
      platform: field === "platform" ? value : platform,
      country: field === "country" ? value : country
    };

    const concatenatedValue = `${newGameValue.gameId}|${newGameValue.platform}|${newGameValue.country}`;
    updateAction(index, 'param', concatenatedValue, 'dst_split_sort.game');
    console.log("Updated game value:", concatenatedValue);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">Actions</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddAction}
            className="flex items-center gap-1"
            aria-label="Add new action"
            disabled={isSwitchBudgetFormat || mode === 'edit'}
            hidden={true}
          >
            <PlusIcon className="h-4 w-4" />
            Add Action
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {formData.actions.map((action, index) => {
          const isIncrease = action.type === 'increase_budget';
          const isDecrease = action.type === 'decrease_budget';
          const isRebalance = action.type === 'rebalance_budget';
          const isSet = action.type === 'set_budget';

          const { gameId, platform, country } = splitGameValue(getParamValue(action, 'dst_split_sort', {}).game || null);
          const filteredApps = searchValue
            ? appList.filter(app =>
              app.toLowerCase().includes(searchValue.toLowerCase())
            )
            : appList;

          const Row = ({ index: rowIndex, style }: { index: number; style: React.CSSProperties }) => {
            const app = filteredApps[rowIndex];
            const { gameId } = splitGameValue(formData.conditions[index].game || null);

            return (
              <div style={style}>
                <CommandItem
                  key={app}
                  value={app}
                  onSelect={(currentValue) => {
                    updateGameValue(action, index, "gameId", currentValue);
                    setOpenAppSelect(null);
                  }}
                >
                  <CheckIcon
                    className={cn(
                      "mr-2 h-4 w-4",
                      gameId === app ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {app}
                </CommandItem>
              </div>
            );
          };

          return (
            <div key={index} className="border p-4 rounded-md relative space-y-4">
              {formData.actions.length > 1 && !isSwitchBudgetFormat && mode !== 'edit' && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveAction(index)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove action ${index + 1}`}
                >
                  <XIcon className="h-4 w-4" />
                </Button>
              )}
              <div className="flex-1 space-y-3">
                {formData.actions.length >= 1 && (<Label className="font-medium">Action #{index + 1}</Label>)}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Label htmlFor={`action-type-${index}`}>Action Type</Label>
                      {mode === 'edit' && (
                        <span className="text-xs text-muted-foreground truncate max-w-[200px]" title="Action type cannot be changed when editing a rule">
                          (Cannot be changed in edit mode)
                        </span>
                      )}
                    </div>
                    <Select
                      value={action.type}
                      onValueChange={(value) => updateAction(index, "type", value)}
                      disabled={isSwitchBudgetFormat || mode === 'edit'}
                    >
                      <SelectTrigger id={`action-type-${index}`} className="mt-1">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.actionType.map((group, groupIndex) => (
                          <SelectGroup key={groupIndex}>
                            <SelectLabel>{group.label}</SelectLabel>
                            {group.options.map(option => (
                              <SelectItem key={option.value} value={option.value}
                                disabled={option.disabled || (isSwitchBudgetFormat !== (option.value === 'rebalance_budget'))
                                }>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {showValueInput(action.type) && (
                    <div>
                      <Label htmlFor={`action-value-${index}`}>Value</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          id={`action-value-${index}`}
                          type="number"
                          min="0"
                          step={getParamValue(action, 'method') === 'percentage' ? "1" : "any"}
                          value={getParamValue(action, 'value')}
                          onChange={e => {
                            const value = e.target.value;
                            const regex = /^\d*\.?\d{0,2}$/;

                            if (value === '' || regex.test(value)) {
                              updateAction(index, "param", value === '' ? '' : Number(value), 'value');
                            }
                          }}
                          onBlur={e => {
                            // Format to 2 decimal places on blur if there's a value
                            const value = e.target.value;
                            if (value && !isNaN(Number(value))) {
                              const numValue = Number(value);
                              const formattedValue = numValue.toFixed(2);
                              updateAction(index, "param", Number(formattedValue), 'value');
                              // Force input to show formatted value
                              e.target.value = formattedValue;
                            } else {
                              updateAction(index, "param", 0, 'value');
                            }
                          }}
                          placeholder={isSet ? "Enter budget" : "Enter value"}
                          disabled={getParamValue(action, 'method') === 'shift'}
                          className={`flex-grow ${validationErrors?.[`action_${index}_value`] ? 'border-red-500 focus:border-red-500' : ''}`}
                        />
                        {showUnitSelector(action.type) && (
                          <Select
                            value={getParamValue(action, 'method', 'percentage')}
                            onValueChange={(value) => updateAction(index, 'param', value, 'method')}
                          >
                            <SelectTrigger className="w-[80px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percentage">%</SelectItem>
                              <SelectItem value="value">Value</SelectItem>
                              {isRebalance && <SelectItem value="shift">Shift</SelectItem>}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                      {validationErrors?.[`action_${index}_value`] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors[`action_${index}_value`]}</p>
                      )}
                    </div>
                  )}

                  {showFrequency(action.type) && (
                    <div>
                      <Label htmlFor={`action-frequency-${index}`}>Action Frequency (minutes)</Label>
                      <Input
                        id={`action-frequency-${index}`}
                        type="number"
                        min="1"
                        value={action.action_frequency ?? ''}
                        onChange={e => updateAction(index, "action_frequency", e.target.value)}
                        placeholder="e.g., 60"
                        className="mt-1"
                      />
                    </div>
                  )}
                </div>

                {isSwitchBudgetFormat && (
                  <div className="border-t pt-4 mt-4 space-y-6">
                    <Label className="text-md font-semibold text-gray-700">Budget Split Config (Destination)</Label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                      {/* First row: Mode and Max Campaigns */}
                      <div>
                        <Label htmlFor={`dst-split-mode-${index}`} className="block text-sm font-medium text-gray-700 mb-1">Mode</Label>
                        <Select
                          value={getParamValue(action, 'dst_split_mode', 'equal')}
                          onValueChange={(value) => updateAction(index, 'param', value, 'dst_split_mode')}
                        >
                          <SelectTrigger id={`dst-split-mode-${index}`}>
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="equal">Equal</SelectItem>
                            <SelectItem value="weight">Weight</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor={`dst-split-max-campaigns-${index}`} className="block text-sm font-medium text-gray-700 mb-1">Max Destination</Label>
                        <Input
                          id={`dst-split-max-campaigns-${index}`}
                          type="number"
                          min="1"
                          value={getParamValue(action, 'dst_split_sort', {}).limit || ''}
                          onChange={(e) => {
                            const newLimit = e.target.value ? parseInt(e.target.value) : null;
                            updateAction(index, 'param', newLimit, 'dst_split_sort.limit');
                          }}
                          onBlur={e => {
                            const newLimit = e.target.value ? parseInt(e.target.value) : null;
                            // Remove extra rows in weight map if new limit is less than current row count
                            if (getParamValue(action, 'dst_split_mode') === 'weight') {
                              const currentWeightMap = getParamValue(action, 'dst_split_weight_map', {});
                              const numericKeys = Object.keys(currentWeightMap)
                                .map(Number)
                                .filter(key => !isNaN(key) && key > 0)
                                .sort((a, b) => a - b);

                              if (newLimit !== null && numericKeys.length > newLimit) {
                                // Keep only the first newLimit keys
                                const trimmedKeys = numericKeys.slice(0, newLimit);
                                const trimmedMap: Record<string, any> = { "-1": currentWeightMap["-1"] || 0 };
                                trimmedKeys.forEach((key, idx) => {
                                  trimmedMap[(idx + 1).toString()] = currentWeightMap[key];
                                });
                                updateAction(index, 'param', trimmedMap, 'dst_split_weight_map');
                              }
                            }
                          }}
                          placeholder="e.g., 5"
                          className="mt-1"
                        />
                      </div>
                    </div>

                    {/* Second row: Metrics, Window Days, Aggregation, Sort Order */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* Sort Metrics */}
                      <div>
                        <Label className="block text-sm font-medium text-gray-700 mb-1">Sort Metrics</Label>
                        <Select
                          value={getParamValue(action, 'dst_split_sort', {}).metric}
                          onValueChange={value => updateAction(index, 'param', value, 'dst_split_sort.metric')}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select metric" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.metrics
                              .filter(group => group.label !== "Product")
                              .map((group, groupIndex) => (
                                <SelectGroup key={groupIndex}>
                                  <SelectLabel>{group.label}</SelectLabel>
                                  {group.options.map(metric => (
                                    <SelectItem key={metric.value} value={metric.value} disabled={metric.disabled}>
                                      {metric.label}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Window Days */}
                      <div>
                        <Label>Window Days</Label>
                        <Select
                          value={getParamValue(action, 'dst_split_sort', {}).window_days?.toString() || "7"}
                          onValueChange={value => updateAction(index, 'param', Number(value), 'dst_split_sort.window_days')}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select window days" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.windowDays.map(option => (
                              <SelectItem key={option.value} value={option.value.toString()}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Aggregation */}
                      <div>
                        <Label>Aggregation</Label>
                        <Select
                          value={getParamValue(action, 'dst_split_sort', {}).aggregation || "avg"}
                          onValueChange={value => updateAction(index, 'param', value, 'dst_split_sort.aggregation')}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select aggregation" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.aggregation.map(option => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                                disabled={isProductMetric(getParamValue(action, 'dst_split_sort', {}).metric) && option.value !== "avg"}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Sort Order */}
                      <div>
                        <Label htmlFor={`dst-split-sort-order-${index}`} className="block text-sm font-medium text-gray-700 mb-1">Sort Order</Label>
                        <Select
                          value={getParamValue(action, 'dst_split_sort', {}).order || "desc"}
                          onValueChange={value => updateAction(index, 'param', value, 'dst_split_sort.order')}
                        >
                          <SelectTrigger id={`dst-split-sort-order-${index}`}>
                            <SelectValue placeholder="Select sort order" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="asc">Ascending</SelectItem>
                            <SelectItem value="desc">Descending</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Third row: Game ID, Platform, and Country (only shown for product metrics) */}
                    {isProductMetric(getParamValue(action, 'dst_split_sort', {}).metric) && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Game ID</Label>
                          <Popover open={openAppSelect === index} onOpenChange={(open) => setOpenAppSelect(open ? index : null)}>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={openAppSelect === index}
                                className="w-full justify-between"
                              >
                                {gameId || "Select an app..."}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent
                              className="w-[200px] p-0"
                              align="start"
                              onPointerDownOutside={(e) => e.preventDefault()}
                            >
                              <Command>
                                <CommandInput
                                  placeholder="Search app..."
                                  value={searchValue}
                                  onValueChange={setSearchValue}
                                />
                                <CommandList>
                                  <CommandEmpty>No app found.</CommandEmpty>
                                  <CommandGroup>
                                    <div onWheel={(e) => e.stopPropagation()}>
                                      <List
                                        height={Math.min(filteredApps.length * ITEM_HEIGHT, VISIBLE_COUNT * ITEM_HEIGHT)}
                                        itemCount={filteredApps.length}
                                        itemSize={ITEM_HEIGHT}
                                        width={200}
                                      >
                                        {Row}
                                      </List>
                                    </div>
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          {validationErrors?.[`game_id_${index}`] && (
                            <p className="text-red-500 text-sm mt-1">{validationErrors[`game_id_${index}`]}</p>
                          )}
                        </div>

                        <div>
                          <Label>Platform</Label>
                          <Select
                            value={platform}
                            onValueChange={value => updateGameValue(action, index, "platform", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select platform" />
                            </SelectTrigger>
                            <SelectContent>
                              {PLATFORMS.map(platform => (
                                <SelectItem key={platform.value} value={platform.value}>
                                  {platform.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {validationErrors?.[`platform_${index}`] && (
                            <p className="text-red-500 text-sm mt-1">{validationErrors[`platform_${index}`]}</p>
                          )}
                        </div>

                        <div>
                          <Label>Country</Label>
                          <Input
                            value={country}
                            onChange={e => updateGameValue(action, index, "country", e.target.value)}
                            placeholder="Enter country code"
                            required
                          />
                          {validationErrors?.[`country_${index}`] && (
                            <p className="text-red-500 text-sm mt-1">{validationErrors[`country_${index}`]}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Weight Map section*/}
                    {getParamValue(action, 'dst_split_mode') === 'weight' && (
                      <div className="pt-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <Label className="text-sm font-medium text-gray-700">Weight Map (Rank to Weight)</Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const currentWeightMap = getParamValue(action, 'dst_split_weight_map', {});
                              const existingKeys = Object.keys(currentWeightMap).map(Number).filter(key => !isNaN(key));
                              const nextKey = existingKeys.length > 0 ? Math.max(...existingKeys) + 1 : 1;

                              // Add a new entry to the weight map
                              updateAction(
                                index,
                                'param',
                                { ...currentWeightMap, [nextKey]: 0 },
                                'dst_split_weight_map'
                              );
                            }}
                            className="flex items-center gap-1"
                            disabled={
                              (() => {
                                const currentWeightMap = getParamValue(action, 'dst_split_weight_map', {});
                                const max = Number(getParamValue(action, 'dst_split_sort', {}).limit);
                                // Only count positive numeric keys (user-defined rows)
                                const rowCount = Object.keys(currentWeightMap).filter(k => !isNaN(Number(k)) && Number(k) > 0).length;
                                return !!max && rowCount >= max;
                              })()
                            }
                          >
                            <PlusIcon className="h-4 w-4" /> Add Row
                          </Button>
                        </div>

                        {validationErrors?.[`action_${index}_weight_map`] && (
                          <p className="text-red-500 text-sm mt-1">{validationErrors[`action_${index}_weight_map`]}</p>
                        )}

                        <div className="overflow-hidden border rounded-lg">
                          <table className="w-full text-sm">
                            <thead className="bg-muted">
                              <tr>
                                <th className="px-4 py-2 text-left font-medium">Order</th>
                                <th className="px-4 py-2 text-left font-medium">Weight</th>
                                <th className="px-4 py-2 w-12"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {(() => {
                                const currentWeightMap = getParamValue(action, 'dst_split_weight_map', {});

                                // Initialize with first row if empty
                                if (Object.keys(currentWeightMap).length === 0) {
                                  const initialMap = { 1: 100, "-1": 0 };
                                  // Update the map asynchronously to avoid state mutation during render
                                  setTimeout(() => {
                                    updateAction(index, 'param', initialMap, 'dst_split_weight_map');
                                  }, 0);
                                  return (
                                    <tr>
                                      <td colSpan={3} className="px-4 py-3 text-center text-muted-foreground">
                                        Initializing...
                                      </td>
                                    </tr>
                                  );
                                }

                                const entries = Object.entries(currentWeightMap);
                                const numericEntries = entries.filter(([key]) => !isNaN(Number(key)) && Number(key) > 0);
                                const sortedEntries = numericEntries.sort(([a], [b]) => Number(a) - Number(b));

                                // Calculate total weight from user-defined entries
                                const totalWeight = sortedEntries.reduce((sum, [_, weight]) => sum + Number(weight || 0), 0);
                                const remainingWeight = Math.max(0, 100 - totalWeight);

                                // Update "Equal Remainder Split" row in the map
                                const updatedMap = { ...currentWeightMap, "-1": remainingWeight };
                                if (JSON.stringify(updatedMap) !== JSON.stringify(currentWeightMap)) {
                                  setTimeout(() => {
                                    updateAction(index, 'param', updatedMap, 'dst_split_weight_map');
                                  }, 0);
                                }

                                return (
                                  <>
                                    {/* User-defined rows */}
                                    {sortedEntries.map(([weight_rank, weight_value], rowIndex) => (
                                      <tr key={weight_rank} className="border-t">
                                        {/* Non-editable Order */}
                                        <td className="px-4 py-2 align-middle">
                                          <span className="text-gray-700 font-medium">{weight_rank}</span>
                                        </td>

                                        {/* Editable Weight */}
                                        <td className="px-4 py-2">
                                          <Input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            placeholder="Weight (e.g., 60)"
                                            value={weight_value as string}
                                            onChange={(e) => {
                                              const updatedMap = {
                                                ...getParamValue(action, 'dst_split_weight_map', {})
                                              };
                                              updatedMap[weight_rank] = e.target.value;
                                              updateAction(index, 'param', updatedMap, 'dst_split_weight_map');
                                            }}
                                            className="w-full"
                                          />
                                        </td>

                                        {/* Delete Row */}
                                        <td className="px-4 py-2">
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                              const currentMap = getParamValue(action, 'dst_split_weight_map', {});
                                              const entries = Object.entries(currentMap);
                                              const numericEntries = entries.filter(([key]) => !isNaN(Number(key)) && Number(key) > 0);
                                              const sortedEntries = numericEntries.sort(([a], [b]) => Number(a) - Number(b));

                                              // Find the index of the row to delete
                                              const deleteIndex = sortedEntries.findIndex(([key]) => key === weight_rank);

                                              // Create new map with sequential ordering
                                              const updatedMap: { [key: string]: any } = { "-1": currentMap["-1"] || 0 };
                                              sortedEntries.forEach(([_, weight], idx) => {
                                                if (idx !== deleteIndex) {
                                                  // Reorder: if index is after deleted item, shift down by 1
                                                  const newOrder = idx > deleteIndex ? idx : idx + 1;
                                                  updatedMap[newOrder.toString()] = weight;
                                                }
                                              });

                                              updateAction(index, 'param', updatedMap, 'dst_split_weight_map');
                                            }}
                                            disabled={sortedEntries.length <= 1}
                                            className="text-muted-foreground hover:text-destructive"
                                            aria-label="Remove weight map row"
                                          >
                                            <Trash2Icon className="h-4 w-4" />
                                          </Button>
                                        </td>
                                      </tr>
                                    ))}

                                    <tr className="border-t bg-gray-50">
                                      <td className="px-4 py-2 align-middle">
                                        <span className="text-gray-600 italic">Equal Remainder Split</span>
                                      </td>
                                      <td className="px-4 py-2">
                                        <span className="text-gray-600 font-medium">{remainingWeight}</span>
                                      </td>
                                      <td className="px-4 py-2">
                                        {/* Empty cell for alignment */}
                                      </td>
                                    </tr>
                                  </>
                                );
                              })()}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {showAdvancedParams(action.type) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t mt-4">
                    {(
                      <>
                        <div>
                          <Label htmlFor={`action-params-cap-${index}`}>Cap (Max Budget)</Label>
                          <Input
                            id={`action-params-cap-${index}`}
                            type="number"
                            min="0"
                            value={getParamValue(action, 'cap')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'cap')}
                            placeholder="Optional max budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-limit-change-percent-${index}`}>Limit Change - Max allowed change %</Label>
                          <Input
                            id={`action-params-limit-change-percent-${index}`}
                            type="number"
                            min="0"
                            max="100"
                            value={getParamValue(action, 'limit_change_percentage')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'limit_change_percentage')}
                            placeholder="Optional limit change %"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-limit-change-value-${index}`}>Limit Change - Max allowed change value</Label>
                          <Input
                            id={`action-params-limit-change-value-${index}`}
                            type="number"
                            min="0"
                            value={getParamValue(action, 'limit_change_value')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'limit_change_value')}
                            placeholder="Optional limit change value"
                            className="mt-1"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {validationErrors?.form && (
          <p className="text-red-500 text-sm mt-1">{validationErrors.form}</p>
        )}
      </CardContent>
    </Card>
  );
}
