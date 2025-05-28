"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateRuleConst } from "@/constants/rules-constants";
import { RuleCondition, RuleCreateInput } from "@/lib/types-rule";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon, XIcon } from "lucide-react";
import React, { useState } from "react";
import { FixedSizeList as List } from "react-window";

const VISIBLE_COUNT = 30;
const ITEM_HEIGHT = 35;

interface RuleConditionsSectionProps {
  appList: string[];
  formData: RuleCreateInput;
  handleAddCondition: (group?: string) => void;
  handleRemoveCondition: (index: number) => void;
  updateCondition: (index: number, field: keyof RuleCondition, value: string | number) => void;
  validationErrors?: Record<string, string>;
}

const PLATFORMS = [
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
];

export function RuleConditionsSection({
  appList,
  formData,
  handleAddCondition,
  handleRemoveCondition,
  updateCondition,
  validationErrors,
}: RuleConditionsSectionProps) {
  const [openAppSelect, setOpenAppSelect] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");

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

  const updateGameValue = (index: number, field: "gameId" | "platform" | "country", value: string) => {
    const currentGame = formData.conditions[index].game || "";
    const { gameId, platform, country } = splitGameValue(currentGame);

    const newGameValue = {
      gameId: field === "gameId" ? value : gameId,
      platform: field === "platform" ? value : platform,
      country: field === "country" ? value : country
    };

    const concatenatedValue = `${newGameValue.gameId}|${newGameValue.platform}|${newGameValue.country}`;
    updateCondition(index, "game", concatenatedValue);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">Conditions</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleAddCondition()}
            className="flex items-center gap-1"
          >
            <PlusIcon className="h-4 w-4" />
            Add Condition
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {formData.conditions.map((condition, index) => {
          const { gameId, platform, country } = splitGameValue(condition.game || null);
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
                    updateGameValue(index, "gameId", currentValue);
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
            <div key={index} className="border p-4 rounded-md relative space-y-3">
              {formData.conditions.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveCondition(index)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  aria-label="Remove condition"
                >
                  <XIcon className="h-4 w-4" />
                </Button>
              )}
              <div className="flex-1 space-y-4 grid grid-cols-1 gap-4">
                {formData.conditions.length >= 1 && (<Label>Condition #{index + 1}</Label>)}

                {/* First row: Metric and Game-related fields */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label>Metric</Label>
                    <Select
                      value={condition.metric}
                      onValueChange={value => updateCondition(index, "metric", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select metric" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.metrics.map((group, groupIndex) => (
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

                  {isProductMetric(condition.metric) && (
                    <>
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
                          onValueChange={value => updateGameValue(index, "platform", value)}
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
                          onChange={e => updateGameValue(index, "country", e.target.value)}
                          placeholder="Enter country code"
                          required
                        />
                        {validationErrors?.[`country_${index}`] && (
                          <p className="text-red-500 text-sm mt-1">{validationErrors[`country_${index}`]}</p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Second row: Operator, Value, Window Days, and Aggregation */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label>Operator</Label>
                    <Select
                      value={condition.operator}
                      onValueChange={value => updateCondition(index, "operator", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.operators.map((group, groupIndex) => {
                          // Only enable Basic Comparison group for product metrics
                          const isBasicComparison = group.label === "Basic Comparison";
                          const shouldShowGroup = isProductMetric(condition.metric) ? isBasicComparison : true;
                          return (
                            <SelectGroup key={groupIndex}>
                              <SelectLabel>{group.label}</SelectLabel>
                              {group.options.map(op => (
                                <SelectItem
                                  key={op.value}
                                  value={op.value}
                                  disabled={!shouldShowGroup || op.disabled}
                                >
                                  {op.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Value</Label>
                    <Input
                      type="number"
                      value={condition.value}
                      onChange={e => updateCondition(index, "value", Number(e.target.value))}
                      placeholder="Value"
                    />
                  </div>

                  <div>
                    <Label>Window Days</Label>
                    <Select
                      value={condition.window_days?.toString() || "7"}
                      onValueChange={value => updateCondition(index, "window_days", Number(value))}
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

                  <div>
                    <Label>Aggregation</Label>
                    <Select
                      value={condition.aggregation || "avg"}
                      onValueChange={value => updateCondition(index, "aggregation", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select aggregation" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.aggregation.map(option => (
                          <SelectItem
                            key={option.value}
                            value={option.value}
                            //tam thoi hard ko select sum. cho backend update sau
                            disabled={isProductMetric(condition.metric) && option.value !== "avg"}
                          >
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {validationErrors?.conditions && (
          <p className="text-red-500 text-sm">{validationErrors.conditions}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default RuleConditionsSection;

export function RuleConditionsSectionSwitchBudget({
  appList,
  formData,
  handleAddCondition,
  handleRemoveCondition,
  updateCondition,
  validationErrors,
}: RuleConditionsSectionProps) {
  const [openAppSelect, setOpenAppSelect] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");

  // Filter conditions by group
  const sourceConditions = formData.conditions.filter(c => c.group === 'src');
  const destinationConditions = formData.conditions.filter(c => c.group === 'dst');

  // Handle adding condition to a specific group
  const handleAddGroupCondition = (group: string) => {
    // Call original add function and then update the group
    handleAddCondition(group);
  };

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

  const updateGameValue = (index: number, field: "gameId" | "platform" | "country", value: string) => {
    const currentGame = formData.conditions[index].game || "";
    const { gameId, platform, country } = splitGameValue(currentGame);

    const newGameValue = {
      gameId: field === "gameId" ? value : gameId,
      platform: field === "platform" ? value : platform,
      country: field === "country" ? value : country
    };

    const concatenatedValue = `${newGameValue.gameId}|${newGameValue.platform}|${newGameValue.country}`;
    updateCondition(index, "game", concatenatedValue);
  };

  const renderConditionGroup = (groupName: string, groupLabel: string, conditions: typeof formData.conditions) => {
    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">{groupLabel} Conditions</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddGroupCondition(groupName)}
              className="flex items-center gap-1"
            >
              <PlusIcon className="h-4 w-4" />
              Add {groupLabel} Condition
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {conditions.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              No {groupLabel.toLowerCase()} conditions added. Click the button above to add one.
            </div>
          ) : (
            conditions.map((condition, groupIndex) => {
              // Find the original index in the full conditions array
              const originalIndex = formData.conditions.findIndex(c => c === condition);
              const { gameId, platform, country } = splitGameValue(condition.game || null);

              const filteredApps = searchValue
                ? appList.filter(app => app.toLowerCase().includes(searchValue.toLowerCase()))
                : appList;

              const Row = ({ index: rowIndex, style }: { index: number; style: React.CSSProperties }) => {
                const app = filteredApps[rowIndex];
                return (
                  <div style={style}>
                    <CommandItem
                      key={app}
                      value={app}
                      onSelect={(currentValue) => {
                        updateGameValue(originalIndex, "gameId", currentValue);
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
                <div key={originalIndex} className="border p-4 rounded-md relative space-y-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveCondition(originalIndex)}
                    className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                    aria-label="Remove condition"
                  >
                    <XIcon className="h-4 w-4" />
                  </Button>

                  <div className="flex-1 space-y-4 grid grid-cols-1 gap-4">
                    <Label>{groupLabel} Condition #{groupIndex + 1}</Label>

                    {/* First row: Metric and Game-related fields */}
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <Label>Metric</Label>
                        <Select
                          value={condition.metric}
                          onValueChange={value => updateCondition(originalIndex, "metric", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select metric" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.metrics.map((group, groupIndex) => (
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

                      {isProductMetric(condition.metric) && (
                        <>
                          <div>
                            <Label>Game ID</Label>
                            <Popover open={openAppSelect === originalIndex} onOpenChange={(open) => setOpenAppSelect(open ? originalIndex : null)}>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  aria-expanded={openAppSelect === originalIndex}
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
                            {validationErrors?.[`game_id_${originalIndex}`] && (
                              <p className="text-red-500 text-sm mt-1">{validationErrors[`game_id_${originalIndex}`]}</p>
                            )}
                          </div>

                          <div>
                            <Label>Platform</Label>
                            <Select
                              value={platform}
                              onValueChange={value => updateGameValue(originalIndex, "platform", value)}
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
                            {validationErrors?.[`platform_${originalIndex}`] && (
                              <p className="text-red-500 text-sm mt-1">{validationErrors[`platform_${originalIndex}`]}</p>
                            )}
                          </div>

                          <div>
                            <Label>Country</Label>
                            <Input
                              value={country}
                              onChange={e => updateGameValue(originalIndex, "country", e.target.value)}
                              placeholder="Enter country code"
                              required
                            />
                            {validationErrors?.[`country_${originalIndex}`] && (
                              <p className="text-red-500 text-sm mt-1">{validationErrors[`country_${originalIndex}`]}</p>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Second row: Operator, Value, Window Days, and Aggregation */}
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <Label>Operator</Label>
                        <Select
                          value={condition.operator}
                          onValueChange={value => updateCondition(originalIndex, "operator", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select operator" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.operators.map((group, groupIndex) => {
                              const isBasicComparison = group.label === "Basic Comparison";
                              const shouldShowGroup = isProductMetric(condition.metric) ? isBasicComparison : true;
                              return (
                                <SelectGroup key={groupIndex}>
                                  <SelectLabel>{group.label}</SelectLabel>
                                  {group.options.map(op => (
                                    <SelectItem
                                      key={op.value}
                                      value={op.value}
                                      disabled={!shouldShowGroup || op.disabled}
                                    >
                                      {op.label}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Value</Label>
                        <Input
                          type="number"
                          value={condition.value}
                          onChange={e => updateCondition(originalIndex, "value", Number(e.target.value))}
                          placeholder="Value"
                        />
                      </div>

                      <div>
                        <Label>Window Days</Label>
                        <Select
                          value={condition.window_days?.toString() || "7"}
                          onValueChange={value => updateCondition(originalIndex, "window_days", Number(value))}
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

                      <div>
                        <Label>Aggregation</Label>
                        <Select
                          value={condition.aggregation || "avg"}
                          onValueChange={value => updateCondition(originalIndex, "aggregation", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select aggregation" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.aggregation.map(option => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                                disabled={isProductMetric(condition.metric) && option.value !== "avg"}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Source Conditions Block */}
      {renderConditionGroup('src', 'Source', sourceConditions)}

      {/* Destination Conditions Block */}
      {renderConditionGroup('dst', 'Destination', destinationConditions)}

      {validationErrors?.conditions && (
        <p className="text-red-500 text-sm mt-2">{validationErrors.conditions}</p>
      )}
    </div>
  );
}