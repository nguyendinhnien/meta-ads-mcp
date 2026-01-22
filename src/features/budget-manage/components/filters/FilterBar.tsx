import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarIcon, FilterIcon } from "lucide-react";

interface FilterBarProps {
  onFilter?: () => void;
}

const months = [
  "January 2025", "February 2025", "March 2025", "April 2025",
  "May 2025", "June 2025", "July 2025", "August 2025",
  "September 2025", "October 2025", "November 2025", "December 2025"
];

const appNames = ["Puzzle Quest", "Dragon Strike", "Farm Heroes", "Space Wars", "Racing Rivals"];
const channels = ["Facebook", "Google", "3rd Parties"];
const platforms = ["iOS", "Android"];

export const FilterBar = ({ onFilter }: FilterBarProps) => {
  return (
    <div className="bg-card rounded-xl border p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <FilterIcon className="h-4 w-4 text-primary" />
        <h3 className="font-medium text-sm">Filters</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <Select defaultValue="February 2025">
          <SelectTrigger className="bg-background">
            <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Select Month" />
          </SelectTrigger>
          <SelectContent>
            {months.map((month) => (
              <SelectItem key={month} value={month}>{month}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All AppNames" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All AppNames</SelectItem>
            {appNames.map((appName) => (
              <SelectItem key={appName} value={appName}>{appName}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All Channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Channels</SelectItem>
            {channels.map((channel) => (
              <SelectItem key={channel} value={channel}>{channel}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All Platforms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Platforms</SelectItem>
            {platforms.map((platform) => (
              <SelectItem key={platform} value={platform}>{platform}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={onFilter} className="bg-primary hover:bg-primary/90">
          Apply Filters
        </Button>
      </div>
    </div>
  );
};
