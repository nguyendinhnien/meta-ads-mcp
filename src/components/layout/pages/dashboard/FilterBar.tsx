import { useEffect, useMemo, useState } from "react";

import { addDays, format } from "date-fns";
import { CalendarIcon, RefreshCwIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { useKeys } from "@/providers/keys-provider";

import { platformOptions } from "@/constants/dashboard-constants";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

interface FilterBarProps {
  filters: {
    game: string;
    geo: string;
    platform: string;
    channel: string;
  };
  onFilterChange: (key: string, value: string) => void;
  onRefresh: () => void;
  dateRange?: DateRange;
  onDateRangeChange?: (dateRange: DateRange | undefined) => void;
}

const FilterBar = ({ filters, onFilterChange, onRefresh, dateRange, onDateRangeChange }: FilterBarProps) => {
  const { keys } = useKeys();
  const { gameOptions: scopedGames } = useV2Scope();
  const workspace = keys.workspace;
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [showCustomCalendar, setShowCustomCalendar] = useState(false);
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(dateRange);

  // Default to last 14 days if no dateRange provided
  const currentDateRange = dateRange || {
    from: addDays(new Date(), -14),
    to: new Date(),
  };

  // Sync customDateRange when dateRange prop changes
  useEffect(() => {
    if (dateRange) {
      setCustomDateRange(dateRange);
    }
  }, [dateRange]);

  const getDateRangeLabel = () => {
    if (!currentDateRange.from || !currentDateRange.to) return "Last 14 Days";

    // Check if 'to' is today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const toDate = new Date(currentDateRange.to);
    toDate.setHours(0, 0, 0, 0);

    const isToday = toDate.getTime() === today.getTime();

    // Only show "Last x Days" if to date is today
    if (isToday) {
      const daysDiff = Math.ceil(
        (currentDateRange.to.getTime() - currentDateRange.from.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (daysDiff === 0) return "Today";
      if (daysDiff === 1) return "Last 2 Days";
      if (daysDiff === 2) return "Last 3 Days";
      if (daysDiff === 6) return "Last 7 Days";
      if (daysDiff === 13) return "Last 14 Days";
      if (daysDiff === 29) return "Last 30 Days";
    }

    // Otherwise show actual date range
    return `${format(currentDateRange.from, "MMM dd")} - ${format(currentDateRange.to, "MMM dd")}`;
  };

  const handlePresetSelect = (preset: string) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    let newRange: DateRange | undefined;

    switch (preset) {
      case "yesterday":
        const yesterday = addDays(today, -1);
        yesterday.setHours(0, 0, 0, 0);
        newRange = { from: yesterday, to: yesterday };
        break;
      case "last3":
        newRange = { from: addDays(today, -2), to: today };
        break;
      case "last7":
        newRange = { from: addDays(today, -6), to: today };
        break;
      case "last14":
        newRange = { from: addDays(today, -13), to: today };
        break;
      case "last30":
        newRange = { from: addDays(today, -29), to: today };
        break;
      case "custom":
        setShowCustomCalendar(true);
        setCustomDateRange(currentDateRange);
        return;
      default:
        return;
    }

    if (newRange) {
      onDateRangeChange?.(newRange);
      setShowCustomCalendar(false);
      setDatePickerOpen(false);
    }
  };

  const handleCustomDateUpdate = () => {
    if (customDateRange?.from && customDateRange?.to) {
      onDateRangeChange?.(customDateRange);
      setDatePickerOpen(false);
    }
  };

  // Get filtered games from keys provider (same as GameSelector)
  const gameOptions = useMemo(() => {
    if (scopedGames.length > 0) {
      return [
        { value: "All", label: "All" },
        ...scopedGames.map((game) => ({
          value: game.app_name,
          label: `${game.game_id} - ${game.app_name}`,
        })),
      ];
    }

    const games = keys.games ?? [];
    const userGames = keys.userInfo?.manageGames ?? [];
    const workspaceGames = keys.workspace?.manageGames ?? [];
    const manageGames = userGames.filter((g) => workspaceGames.includes(g));

    if (!Array.isArray(games) || !Array.isArray(manageGames)) {
      return [{ value: "All", label: "All" }];
    }

    const filtered = games
      .filter((game: any) => manageGames.includes(game.appNameID))
      .map((game: any) => ({
        value: game.appName,
        label: `${game.appNameID} - ${game.appName}`,
      }));

    return [{ value: "All", label: "All" }, ...filtered];
  }, [scopedGames, keys.games, keys.userInfo?.manageGames, keys.workspace?.manageGames]);

  useEffect(() => {
    const validGameValues = gameOptions.map((o) => (typeof o === "string" ? o : o.value));

    if (filters.game && !validGameValues.includes(filters.game)) {
      onFilterChange("game", "");
    }
  }, [gameOptions, filters.game]);

  // Get filtered countries from keys provider (same as CountrySelector)
  const geoOptions = useMemo(() => {
    const countries = keys.countries ?? [];
    const manageCountries = workspace?.manageCountries ?? [];

    if (!Array.isArray(countries) || !Array.isArray(manageCountries)) {
      return [{ value: "All", label: "All" }];
    }

    const filtered = countries
      .filter((country: any) => manageCountries.includes(country.code))
      .map((country: any) => ({
        value: country.code,
        label: `${country.code.toUpperCase()} - ${country.name}`,
      }));

    // return [{ value: 'All', label: 'All' }, ...filtered];
    return [{ value: "All", label: "All" }];
  }, [keys.countries, workspace?.manageCountries]);

  useEffect(() => {
    const validGeoValues = geoOptions.map((o) => (typeof o === "string" ? o : o.value));

    if (filters.geo && !validGeoValues.includes(filters.geo)) {
      onFilterChange("geo", "");
    }
  }, [geoOptions, filters.geo]);

  return (
    <div className="border-border bg-card sticky top-0 z-50 mb-6 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilterSelect
            label="Game"
            value={filters.game}
            options={gameOptions}
            onChange={(v) => onFilterChange("game", v)}
          />
          <FilterSelect
            label="IP2Country"
            value={filters.geo}
            options={geoOptions}
            onChange={(v) => onFilterChange("geo", v)}
          />
          <FilterSelect
            label="Platform"
            value={filters.platform}
            options={platformOptions}
            onChange={(v) => onFilterChange("platform", v)}
          />
          {/* <FilterSelect
            label="Channel"
            value={filters.channel}
            options={channelOptions}
            onChange={(v) => onFilterChange('channel', v)}
          /> */}
        </div>

        <div className="flex items-center gap-3">
          <Popover
            open={datePickerOpen}
            onOpenChange={(open) => {
              setDatePickerOpen(open);
              if (!open) {
                setShowCustomCalendar(false);
              }
            }}
          >
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <CalendarIcon className="h-4 w-4" />
                <span>{getDateRangeLabel()}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="p-2">
                {!showCustomCalendar ? (
                  <div className="grid gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("yesterday")}
                    >
                      Yesterday
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("last3")}
                    >
                      Last 3 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("last7")}
                    >
                      Last 7 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("last14")}
                    >
                      Last 14 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("last30")}
                    >
                      Last 30 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect("custom")}
                    >
                      Custom
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={customDateRange?.from || currentDateRange.from}
                      selected={customDateRange || currentDateRange}
                      onSelect={setCustomDateRange}
                      numberOfMonths={2}
                      disabled={(date) => {
                        const today = new Date();
                        today.setHours(23, 59, 59, 999);
                        return date > today;
                      }}
                    />
                    <div className="border-border flex justify-between gap-2 border-t p-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowCustomCalendar(false);
                          setCustomDateRange(currentDateRange);
                        }}
                      >
                        Back
                      </Button>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowCustomCalendar(false);
                            setCustomDateRange(currentDateRange);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleCustomDateUpdate}>
                          Apply
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="ghost" size="icon" onClick={onRefresh}>
            <RefreshCwIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

type OptionItem = { value: string; label: string } | string;

interface FilterSelectProps {
  label: string;
  value: string;
  options: OptionItem[];
  onChange: (value: string) => void;
}

const FilterSelect = ({ label, value, options, onChange }: FilterSelectProps) => {
  const normalizedOptions = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );

  // 👇 nếu value = '' thì label là All
  const selectedLabel = normalizedOptions.find((opt) => opt.value === value)?.label || (value === "" ? "All" : value);

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>

      <Select
        value={value === "" ? "All" : value}
        onValueChange={(v) => {
          onChange(v === "All" ? "" : v);
        }}
      >
        <SelectTrigger className="h-8 w-40 text-sm">
          <span className="flex-1 truncate text-left">
            <SelectValue>{selectedLabel}</SelectValue>
          </span>
        </SelectTrigger>

        <SelectContent>
          {normalizedOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default FilterBar;
