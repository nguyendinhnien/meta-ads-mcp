"use client";
import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { RuleCreateInput } from "@/lib/types-rule";
import { cn } from "@/lib/utils";

interface ScheduleGridSectionProps {
  formData: RuleCreateInput;
  typeScheduleGrid: string;
  setTypeScheduleGrid: (value: string) => void;
  handleCheckedChange: (day: string, hour: number, checked: boolean) => void;
  setFormData: React.Dispatch<React.SetStateAction<RuleCreateInput>>;
  validationErrors?: Record<string, string>;
}

const typeSchedule = [
  { value: "DEFAULT", label: "Default" },
  { value: "CUSTOM", label: "Custom" },
];

const daysOfWeek = [
  { value: "0", label: "Monday" },
  { value: "1", label: "Tuesday" },
  { value: "2", label: "Wednesday" },
  { value: "3", label: "Thursday" },
  { value: "4", label: "Friday" },
  { value: "5", label: "Saturday" },
  { value: "6", label: "Sunday" },
];

export default function ScheduleGridSection({
  formData,
  typeScheduleGrid,
  setTypeScheduleGrid,
  handleCheckedChange,
  setFormData,
  validationErrors,
}: ScheduleGridSectionProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const ScheduleGridMemo = useMemo(() => {
    if (typeScheduleGrid === typeSchedule[0].value) return null;

    return (
      <div className="grid grid-cols-[auto_repeat(24,1fr)] gap-1">
        <div className="h-8" />
        {[...Array(24)].map((_, hour) => (
          <div
            key={hour}
            className={cn(
              "flex items-center justify-center font-semibold text-sm transition-colors",
              hoveredHour === hour && "bg-primary"
            )}
            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed', height: '60px' }}
          >
            {hour.toString().padStart(2, '0')}:00
          </div>
        ))}

        {daysOfWeek.map(day => (
          <React.Fragment key={day.value}>
            <div className={cn(
              "flex items-center justify-end pr-2 font-semibold text-sm min-w-[100px] transition-colors",
              hoveredDay === day.value && "bg-primary"
            )}>
              {day.label}
            </div>

            {[...Array(24)].map((_, hour) => (
              <div
                key={`${day.value}-${hour}`}
                className={cn(
                  "flex items-center justify-center transition-colors",
                  (hoveredDay === day.value || hoveredHour === hour) && "bg-primary/10"
                )}
                onMouseEnter={() => {
                  setHoveredDay(day.value);
                  setHoveredHour(hour);
                }}
                onMouseLeave={() => {
                  setHoveredDay(null);
                  setHoveredHour(null);
                }}
              >
                <Checkbox
                  id={`${day.value}-${hour}`}
                  checked={formData.schedule_config?.[day.value]?.includes(hour) || false}
                  onCheckedChange={(checked) => handleCheckedChange(day.value, hour, checked as boolean)}
                  className={cn(
                    "h-6 w-6 rounded-sm transition-colors",
                    formData.schedule_config?.[day.value]?.includes(hour)
                      ? "bg-primary"
                      : "hover:bg-muted"
                  )}
                />
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    );
  }, [formData.schedule_config, typeScheduleGrid, handleCheckedChange, hoveredDay, hoveredHour]);

  return (
    <div>
      <div className="mt-4">
        <Label>Optional Schedule Config (day_of_week_str: [hour,...])</Label>
        <Select
          value={typeScheduleGrid}
          onValueChange={(value) => {
            setTypeScheduleGrid(value);
            if (value === 'DEFAULT') {
              setFormData(prev => ({ ...prev, schedule_config: null }));
            } else {
              const newScheduleConfig: Record<string, number[]> = {};
              daysOfWeek.forEach(day => {
                newScheduleConfig[day.value] = [];
              });
              // Reset frequency to minimum when switching to custom schedule
              setFormData(prev => ({ ...prev, frequency: 1 }));
              setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
            }
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select schedule type" />
          </SelectTrigger>
          <SelectContent>
            {typeSchedule.map(mode => (
              <SelectItem key={mode.value} value={mode.value}>
                {mode.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {typeScheduleGrid === 'CUSTOM' && (
        <div className="mt-4">
          <Card>
            <CardContent className="p-4">
              {ScheduleGridMemo}

              <div className="flex justify-end gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    const newScheduleConfig: Record<string, number[]> = {};
                    daysOfWeek.forEach(day => {
                      newScheduleConfig[day.value] = Array.from({ length: 24 }, (_, i) => i);
                    });
                    setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
                  }}
                >
                  Select All
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const newScheduleConfig: Record<string, number[]> = {};
                    daysOfWeek.forEach(day => {
                      newScheduleConfig[day.value] = [];
                    });
                    setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
                  }}
                >
                  Clear All
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      {validationErrors?.schedule_config && (
        <p className="text-red-500 text-sm mt-2">{validationErrors.schedule_config}</p>
      )}
    </div>
  );
}
