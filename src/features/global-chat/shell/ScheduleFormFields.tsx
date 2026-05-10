"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ScheduleFrequency } from "@/lib/types/schedule";

export interface ScheduleFormValue {
  name: string;
  description: string;
  active: boolean;
  frequency: ScheduleFrequency;
  runTime: string;
  timezone: string;
}

export type ScheduleFormErrors = Partial<Record<keyof ScheduleFormValue, string>>;

interface Props {
  value: ScheduleFormValue;
  onChange: (patch: Partial<ScheduleFormValue>) => void;
  errors: ScheduleFormErrors;
  disabled?: boolean;
}

export function ScheduleFormFields({ value, onChange, errors, disabled }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="schedule-name">Tên</Label>
        <Input
          id="schedule-name"
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          disabled={disabled}
          maxLength={120}
        />
        {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
      </div>

      <div>
        <Label htmlFor="schedule-desc">Ghi chú (optional)</Label>
        <Textarea
          id="schedule-desc"
          rows={2}
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
          disabled={disabled}
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          checked={value.active}
          onCheckedChange={(v) => onChange({ active: v })}
          disabled={disabled}
        />
        <Label>Active</Label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="schedule-freq">Tần suất</Label>
          <select
            id="schedule-freq"
            value={value.frequency}
            onChange={(e) =>
              onChange({ frequency: e.target.value as ScheduleFrequency })
            }
            disabled={disabled}
            className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
          >
            <option value="daily">Hàng ngày</option>
            <option value="weekly">Hàng tuần</option>
          </select>
          {errors.frequency && (
            <p className="mt-1 text-xs text-destructive">{errors.frequency}</p>
          )}
        </div>
        <div>
          <Label htmlFor="schedule-time">Giờ chạy</Label>
          <Input
            id="schedule-time"
            type="time"
            value={value.runTime}
            onChange={(e) => onChange({ runTime: e.target.value })}
            disabled={disabled}
          />
          {errors.runTime && (
            <p className="mt-1 text-xs text-destructive">{errors.runTime}</p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="schedule-tz">Timezone</Label>
        <Input
          id="schedule-tz"
          value={value.timezone}
          onChange={(e) => onChange({ timezone: e.target.value })}
          disabled={disabled}
          placeholder="Asia/Ho_Chi_Minh"
        />
        {errors.timezone && (
          <p className="mt-1 text-xs text-destructive">{errors.timezone}</p>
        )}
      </div>
    </div>
  );
}
