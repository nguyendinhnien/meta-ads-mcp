import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { CalendarIcon, RefreshCwIcon } from 'lucide-react';
import {
  geoOptions,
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
}

const FilterBar = ({ filters, onFilterChange, onRefresh }: FilterBarProps) => {
  return (
    <div className="glass-card rounded-lg p-4 mb-6">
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
          <Button variant="outline" size="sm" className="gap-2">
            <CalendarIcon className="w-4 h-4" />
            <span>Last 14 Days</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={onRefresh}>
            <RefreshCwIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

interface FilterSelectProps {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

const FilterSelect = ({ label, value, options, onChange }: FilterSelectProps) => (
  <div className="flex items-center gap-2">
    <span className="text-xs text-muted-foreground font-medium">{label}</span>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[130px] h-8 text-sm bg-secondary/50 border-border/50">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>{option}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default FilterBar;
