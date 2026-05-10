"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  METRIC_WINDOW_PRESETS,
  type MetricWindowPreset,
  type ScheduleFrequency,
} from "@/lib/types/schedule";

export interface ScheduleFormValue {
  name: string;
  description: string;
  active: boolean;
  prompt: string;
  preset: MetricWindowPreset;
  frequency: ScheduleFrequency;
  runTime: string;
  timezone: string;
}

export type ScheduleFormErrors = Partial<Record<keyof ScheduleFormValue, string>>;

export type ScheduleFormLockedField = keyof ScheduleFormValue;

interface Props {
  value: ScheduleFormValue;
  onChange: (patch: Partial<ScheduleFormValue>) => void;
  errors: ScheduleFormErrors;
  disabled?: boolean;
  lockedFields?: ReadonlyArray<ScheduleFormLockedField>;
}

export function ScheduleFormFields({
  value,
  onChange,
  errors,
  disabled,
  lockedFields,
}: Props) {
  const isLocked = (field: ScheduleFormLockedField): boolean =>
    Boolean(disabled) || (lockedFields?.includes(field) ?? false);

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="schedule-name">Tên</Label>
        <Input
          id="schedule-name"
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          disabled={isLocked("name")}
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
          disabled={isLocked("description")}
        />
      </div>

      <div>
        <Label htmlFor="schedule-prompt">
          Prompt <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="schedule-prompt"
          rows={4}
          value={value.prompt}
          onChange={(e) => onChange({ prompt: e.target.value })}
          disabled={isLocked("prompt")}
          placeholder="VD: Tạo brief sáng tóm tắt performance ngày qua, focus spend + CTR + 3 ad set kém nhất."
        />
        {errors.prompt && (
          <p className="mt-1 text-xs text-destructive">{errors.prompt}</p>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground">
          BE chạy agent với prompt này mỗi lần lịch fire.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Switch
          checked={value.active}
          onCheckedChange={(v) => onChange({ active: v })}
          disabled={isLocked("active")}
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
            disabled={isLocked("frequency")}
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
            disabled={isLocked("runTime")}
          />
          {errors.runTime && (
            <p className="mt-1 text-xs text-destructive">{errors.runTime}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="schedule-preset">Dữ liệu phân tích</Label>
          <select
            id="schedule-preset"
            value={value.preset}
            onChange={(e) =>
              onChange({ preset: e.target.value as MetricWindowPreset })
            }
            disabled={isLocked("preset")}
            className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
          >
            {METRIC_WINDOW_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          {errors.preset && (
            <p className="mt-1 text-xs text-destructive">{errors.preset}</p>
          )}
        </div>
        <div>
          <Label htmlFor="schedule-tz">Timezone</Label>
          <Input
            id="schedule-tz"
            value={value.timezone}
            onChange={(e) => onChange({ timezone: e.target.value })}
            disabled={isLocked("timezone")}
            placeholder="Asia/Ho_Chi_Minh"
          />
          {errors.timezone && (
            <p className="mt-1 text-xs text-destructive">{errors.timezone}</p>
          )}
        </div>
      </div>
    </div>
  );
}
