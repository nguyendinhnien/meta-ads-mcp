"use client";

import { useEffect, useState } from "react";
import { Trash2Icon } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { isValidIanaTimezone } from "../lib/schedule-serializer";
import {
  deleteScheduleRequest,
  patchScheduleRequest,
} from "../lib/schedule-mutations";
import {
  ScheduleFormFields,
  type ScheduleFormErrors,
  type ScheduleFormValue,
} from "./ScheduleFormFields";
import { getAgentById } from "../lib/agent-catalog";
import type { ScheduleDescriptor, SchedulePatch } from "@/lib/types/schedule";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

interface Props {
  schedule: ScheduleDescriptor | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function toFormValue(s: ScheduleDescriptor): ScheduleFormValue {
  return {
    name: s.name,
    description: s.description ?? "",
    active: s.active,
    prompt: s.prompt,
    preset: s.scope.metricWindow.preset,
    frequency: s.frequency,
    runTime: s.runTime,
    timezone: s.timezone,
  };
}

function diff(initial: ScheduleFormValue, current: ScheduleFormValue): SchedulePatch {
  const out: SchedulePatch = {};
  if (initial.name !== current.name) out.name = current.name;
  if (initial.description !== current.description) out.description = current.description;
  if (initial.active !== current.active) out.active = current.active;
  if (initial.prompt !== current.prompt) out.prompt = current.prompt;
  if (initial.frequency !== current.frequency) out.frequency = current.frequency;
  if (initial.runTime !== current.runTime) out.run_time = current.runTime;
  if (initial.timezone !== current.timezone) out.timezone = current.timezone;
  // preset is part of scope.metric_window — locked post-create per spec.
  return out;
}

export function ScheduleEditModal({ schedule, open, onClose, onSaved }: Props) {
  const { resolveWorkspaceLabel, resolveAdAccountLabel } = useV2Scope();
  const initialFormValue = schedule ? toFormValue(schedule) : null;
  const [value, setValue] = useState<ScheduleFormValue | null>(initialFormValue);
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  useEffect(() => {
    setValue(schedule ? toFormValue(schedule) : null);
    setErrors({});
    setTopError(null);
    setConfirmDelete(false);
  }, [schedule]);

  if (!schedule || !value) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const agentName = getAgentById(schedule.agentId)?.displayName ?? schedule.agentId;
  const initial = toFormValue(schedule);
  const workspaceLabel = resolveWorkspaceLabel(schedule.scope.workspaceCode);
  const adAccountLabel = resolveAdAccountLabel(schedule.scope.adAccountId);
  const scopeText = `${workspaceLabel}${
    schedule.scope.gameName ? ` / ${schedule.scope.gameName}` : ""
  } / ${adAccountLabel}`;

  const handleSave = async () => {
    const nextErrors: ScheduleFormErrors = {};
    if (!value.name.trim()) nextErrors.name = "Tên không được trống";
    if (!value.prompt.trim()) nextErrors.prompt = "Prompt không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      nextErrors.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const patch = diff(initial, value);
    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }

    setSubmitting(true);
    setTopError(null);
    try {
      await patchScheduleRequest(schedule.id, patch);
      onSaved();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    setTopError(null);
    try {
      await deleteScheduleRequest(schedule.id);
      onSaved();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(96vw,920px)] max-w-4xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa lịch</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-[250px_minmax(0,1fr)]">
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm md:sticky md:top-0">
            <p className="font-medium">{agentName}</p>
            <p className="text-xs text-muted-foreground truncate" title={`Scope: ${scopeText}`}>
              Scope: {scopeText}
            </p>
            <p className="text-[11px] text-muted-foreground italic">
              Scope khoá sau khi tạo. Tạo lịch mới nếu cần đổi scope.
            </p>
          </div>

          <div className="space-y-2">
            <ScheduleFormFields
              value={value}
              onChange={(patch) =>
                setValue((v) => ({ ...(v as ScheduleFormValue), ...patch }))
              }
              errors={errors}
              disabled={submitting}
              lockedFields={["preset"]}
            />

            {topError && <p className="text-sm text-destructive">{topError}</p>}
          </div>
        </div>

        <DialogFooter className="!justify-between">
          {confirmDelete ? (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={submitting}
              >
                Huỷ xoá
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={submitting}
              >
                Xác nhận xoá
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              disabled={submitting}
              className="text-destructive hover:text-destructive"
            >
              <Trash2Icon className="size-3.5" /> Xoá schedule
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Huỷ
            </Button>
            <Button onClick={handleSave} disabled={submitting}>
              {submitting ? "Đang lưu…" : "Lưu"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
