import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, RefreshCwIcon } from 'lucide-react';
import { useKeys } from '@/providers/keys-provider';
import { useMemo, useState, useEffect } from 'react';
import { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import {
  platformOptions,
  channelOptions,
  campaignOptions,
  adSetOptions,
  adOptions
} from '@/lib/mockData';

interface FilterBarProps {
  filters: {
    geo: string;
    platform: string;
    channel: string;
    campaign: string;
    adSet: string;
    ad: string;
  };
  onFilterChange: (key: string, value: string) => void;
  onRefresh: () => void;
  dateRange?: DateRange;
  onDateRangeChange?: (dateRange: DateRange | undefined) => void;
}

const FilterBar = ({ filters, onFilterChange, onRefresh, dateRange, onDateRangeChange }: FilterBarProps) => {
  const { keys } = useKeys();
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
    if (!currentDateRange.from || !currentDateRange.to) return 'Last 14 Days';
    
    // Check if 'to' is today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const toDate = new Date(currentDateRange.to);
    toDate.setHours(0, 0, 0, 0);
    
    const isToday = toDate.getTime() === today.getTime();
    
    // Only show "Last x Days" if to date is today
    if (isToday) {
      const daysDiff = Math.ceil((currentDateRange.to.getTime() - currentDateRange.from.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff === 0) return 'Today';
      if (daysDiff === 1) return 'Last 2 Days';
      if (daysDiff === 2) return 'Last 3 Days';
      if (daysDiff === 6) return 'Last 7 Days';
      if (daysDiff === 13) return 'Last 14 Days';
      if (daysDiff === 29) return 'Last 30 Days';
    }
    
    // Otherwise show actual date range
    return `${format(currentDateRange.from, 'MMM dd')} - ${format(currentDateRange.to, 'MMM dd')}`;
  };

  const handlePresetSelect = (preset: string) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    let newRange: DateRange | undefined;
    
    switch (preset) {
      case 'yesterday':
        const yesterday = addDays(today, -1);
        yesterday.setHours(0, 0, 0, 0);
        newRange = { from: yesterday, to: yesterday };
        break;
      case 'last3':
        newRange = { from: addDays(today, -2), to: today };
        break;
      case 'last7':
        newRange = { from: addDays(today, -6), to: today };
        break;
      case 'last14':
        newRange = { from: addDays(today, -13), to: today };
        break;
      case 'last30':
        newRange = { from: addDays(today, -29), to: today };
        break;
      case 'custom':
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

  // Get filtered countries from keys provider (same as CountrySelector)
  const geoOptions = useMemo(() => {
    const countries = keys.countries ?? [];
    const manageCountries = workspace?.manageCountries ?? [];

    if (!Array.isArray(countries) || !Array.isArray(manageCountries)) {
      return [{ value: 'All', label: 'All' }];
    }

    const filtered = countries
      .filter((country: any) => manageCountries.includes(country.code))
      .map((country: any) => ({
        value: country.code,
        label: `${country.code.toUpperCase()} - ${country.name}`
      }));

    return [{ value: 'All', label: 'All' }, ...filtered];
  }, [keys.countries, workspace?.manageCountries]);

  return (
    <div className="rounded-lg border border-border bg-card p-4 mb-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <FilterSelect
            label="Geo"
            value={filters.geo}
            options={geoOptions}
            onChange={(v) => onFilterChange('geo', v)}
          />
          <FilterSelect
            label="Platform"
            value={filters.platform}
            options={platformOptions}
            onChange={(v) => onFilterChange('platform', v)}
          />
          <FilterSelect
            label="Channel"
            value={filters.channel}
            options={channelOptions}
            onChange={(v) => onFilterChange('channel', v)}
          />
          <FilterSelect
            label="Campaign"
            value={filters.campaign}
            options={campaignOptions}
            onChange={(v) => onFilterChange('campaign', v)}
          />
          <FilterSelect
            label="Ad Set"
            value={filters.adSet}
            options={adSetOptions}
            onChange={(v) => onFilterChange('adSet', v)}
          />
          <FilterSelect
            label="Ad"
            value={filters.ad}
            options={adOptions}
            onChange={(v) => onFilterChange('ad', v)}
          />
        </div>

        <div className="flex items-center gap-3">
          <Popover open={datePickerOpen} onOpenChange={(open) => {
            setDatePickerOpen(open);
            if (!open) {
              setShowCustomCalendar(false);
            }
          }}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <CalendarIcon className="w-4 h-4" />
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
                      onClick={() => handlePresetSelect('yesterday')}
                    >
                      Yesterday
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect('last3')}
                    >
                      Last 3 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect('last7')}
                    >
                      Last 7 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect('last14')}
                    >
                      Last 14 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect('last30')}
                    >
                      Last 30 Days
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start text-left font-normal"
                      onClick={() => handlePresetSelect('custom')}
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
                    <div className="flex justify-between gap-2 p-2 border-t border-border">
                      <Button variant="ghost" size="sm" onClick={() => {
                        setShowCustomCalendar(false);
                        setCustomDateRange(currentDateRange);
                      }}>
                        Back
                      </Button>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => {
                          setShowCustomCalendar(false);
                          setCustomDateRange(currentDateRange);
                        }}>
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
            <RefreshCwIcon className="w-4 h-4" />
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
  // Handle both old format (string[]) and new format (Array<{value, label}>)
  const normalizedOptions = options.map((option) =>
    typeof option === 'string'
      ? { value: option, label: option }
      : option
  );

  const selectedLabel = normalizedOptions.find(opt => opt.value === value)?.label || value;

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground font-medium">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[160px] h-8 text-sm">
          <SelectValue>{selectedLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {normalizedOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default FilterBar;
