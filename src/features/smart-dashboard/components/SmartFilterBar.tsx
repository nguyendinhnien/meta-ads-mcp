import { useEffect, useMemo, useState } from "react";

import { addDays, format } from "date-fns";
import { CalendarIcon, CheckIcon, ChevronDownIcon, RefreshCwIcon, SearchIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { platformOptions } from "@/constants/dashboard-constants";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { cn } from "@/lib/utils";

const SMART_DASHBOARD_RECENT_GAMES_KEY = "smart_dashboard_recent_games_v1";
const MAX_RECENT_GAMES = 4;

interface SmartFilterBarProps {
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

const SmartFilterBar = ({ filters, onFilterChange, onRefresh, dateRange, onDateRangeChange }: SmartFilterBarProps) => {
  const { allGameOptions } = useV2Scope();
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [showCustomCalendar, setShowCustomCalendar] = useState(false);
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(dateRange);

  const currentDateRange = dateRange || {
    from: addDays(new Date(), -14),
    to: new Date(),
  };

  useEffect(() => {
    if (dateRange) {
      setCustomDateRange(dateRange);
    }
  }, [dateRange]);

  const getDateRangeLabel = () => {
    if (!currentDateRange.from || !currentDateRange.to) return "Last 14 Days";

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const toDate = new Date(currentDateRange.to);
    toDate.setHours(0, 0, 0, 0);

    const isToday = toDate.getTime() === today.getTime();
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

    return `${format(currentDateRange.from, "MMM dd")} - ${format(currentDateRange.to, "MMM dd")}`;
  };

  const handlePresetSelect = (preset: string) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    let newRange: DateRange | undefined;
    switch (preset) {
      case "yesterday": {
        const yesterday = addDays(today, -1);
        yesterday.setHours(0, 0, 0, 0);
        newRange = { from: yesterday, to: yesterday };
        break;
      }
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

  const gameOptions = useMemo(() => {
    return allGameOptions.map((game) => ({
      value: game.app_name,
      label: `${game.game_id} - ${game.app_name}`,
    }));
  }, [allGameOptions]);

  useEffect(() => {
    if (gameOptions.length === 0) return;
    const validGameValues = gameOptions.map((o) => (typeof o === "string" ? o : o.value));
    if (!filters.game || !validGameValues.includes(filters.game)) {
      onFilterChange("game", validGameValues[0]);
    }
  }, [gameOptions, filters.game]);

  const geoOptions = useMemo(() => {
    return [{ value: "All", label: "All" }];
  }, []);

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
            allowAll={false}
            onChange={(v) => onFilterChange("game", v)}
            searchable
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
  allowAll?: boolean;
  onChange: (value: string) => void;
  searchable?: boolean;
}

const normalizeOption = (option: OptionItem) => (typeof option === "string" ? { value: option, label: option } : option);

const readRecentGames = () => {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(SMART_DASHBOARD_RECENT_GAMES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
};

const writeRecentGames = (values: string[]) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(SMART_DASHBOARD_RECENT_GAMES_KEY, JSON.stringify(values));
  } catch {
    // localStorage can be unavailable in private browsing; filtering should still work.
  }
};

const FilterSelect = ({ label, value, options, allowAll = true, onChange, searchable = false }: FilterSelectProps) => {
  const normalizedOptions = options.map((option) =>
    normalizeOption(option),
  );

  const fallbackValue = allowAll ? "All" : normalizedOptions[0]?.value || "";
  const fallbackLabel = allowAll ? "All" : normalizedOptions[0]?.label || "";
  const selectedLabel = normalizedOptions.find((opt) => opt.value === value)?.label || (value === "" ? fallbackLabel : value);
  const selectedValue = value === "" ? fallbackValue : value;

  if (searchable) {
    return (
      <SearchableFilterSelect
        label={label}
        selectedLabel={selectedLabel}
        selectedValue={selectedValue}
        options={normalizedOptions}
        onChange={onChange}
      />
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>

      <Select
        value={selectedValue}
        onValueChange={(v) => {
          onChange(allowAll && v === "All" ? "" : v);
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

interface SearchableFilterSelectProps {
  label: string;
  selectedLabel: string;
  selectedValue: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

const SearchableFilterSelect = ({
  label,
  selectedLabel,
  selectedValue,
  options,
  onChange,
}: SearchableFilterSelectProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recentValues, setRecentValues] = useState<string[]>([]);

  useEffect(() => {
    setRecentValues(readRecentGames());
  }, []);

  const validValues = useMemo(() => new Set(options.map((option) => option.value)), [options]);

  const recentOptions = useMemo(() => {
    return recentValues
      .filter((recentValue) => validValues.has(recentValue))
      .map((recentValue) => options.find((option) => option.value === recentValue))
      .filter((option): option is { value: string; label: string } => Boolean(option));
  }, [options, recentValues, validValues]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchesQuery = (option: { value: string; label: string }) => {
    if (!normalizedQuery) return true;
    return `${option.value} ${option.label}`.toLowerCase().includes(normalizedQuery);
  };

  const visibleRecentOptions = recentOptions.filter(matchesQuery);
  const visibleRecentValues = new Set(visibleRecentOptions.map((option) => option.value));
  const allOptions = options.filter((option) => matchesQuery(option) && !visibleRecentValues.has(option.value));

  const rememberSelection = (nextValue: string) => {
    const nextRecentValues = [nextValue, ...recentValues.filter((recentValue) => recentValue !== nextValue)].slice(
      0,
      MAX_RECENT_GAMES,
    );
    setRecentValues(nextRecentValues);
    writeRecentGames(nextRecentValues);
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    rememberSelection(nextValue);
    setQuery("");
    setOpen(false);
  };

  const renderOption = (option: { value: string; label: string }) => (
    <button
      key={option.value}
      type="button"
      role="option"
      aria-selected={selectedValue === option.value}
      className={cn(
        "hover:bg-accent hover:text-accent-foreground flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm",
        selectedValue === option.value && "bg-accent/70",
      )}
      onClick={() => handleSelect(option.value)}
    >
      <span className="min-w-0 flex-1 truncate">{option.label}</span>
      {selectedValue === option.value ? <CheckIcon className="h-4 w-4 shrink-0" /> : null}
    </button>
  );

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${label} ${selectedLabel}`}
            className="h-8 w-48 justify-between gap-2 px-3 text-sm font-normal"
          >
            <span className="min-w-0 flex-1 truncate text-left">{selectedLabel}</span>
            <ChevronDownIcon className="h-4 w-4 shrink-0 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-2" align="start">
          <div className="border-input mb-2 flex h-9 items-center gap-2 rounded-md border px-2">
            <SearchIcon className="text-muted-foreground h-4 w-4 shrink-0" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search game"
              className="h-7 border-0 px-0 shadow-none focus-visible:ring-0"
            />
          </div>

          <div role="listbox" aria-label={`${label} options`} className="max-h-80 overflow-y-auto">
            {visibleRecentOptions.length > 0 ? (
              <div role="group" aria-label="Your most viewed" className="mb-1">
                <div className="text-foreground px-2 py-1 text-sm font-semibold">Your most viewed</div>
                {visibleRecentOptions.map(renderOption)}
              </div>
            ) : null}

            {allOptions.length > 0 ? (
              <div role="group" aria-label="All games">
                <div className="text-foreground px-2 py-1 text-sm font-semibold">All</div>
                {allOptions.map(renderOption)}
              </div>
            ) : (
              <div className="text-muted-foreground px-2 py-6 text-center text-sm">No games found</div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default SmartFilterBar;
