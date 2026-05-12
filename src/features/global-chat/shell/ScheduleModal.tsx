"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAgentScope } from "../lib/use-agent-scope";
import { createScheduleRequest } from "../lib/schedule-mutations";
import { isValidIanaTimezone } from "../lib/schedule-serializer";
import { getAgentById } from "../lib/agent-catalog";
import {
  ScheduleFormFields,
  type ScheduleFormErrors,
  type ScheduleFormValue,
} from "./ScheduleFormFields";
import type { AgentId } from "@/lib/types/agent-objects";
import {
  DEFAULT_METRIC_PRESET_BY_AGENT,
  DEFAULT_PROMPT_BY_AGENT,
  FALLBACK_DEFAULT_PROMPT,
} from "@/lib/types/schedule";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

interface Props {
  open: boolean;
  onClose: () => void;
  initialAgentId?: AgentId;
  onCreated?: () => void;
}

/**
 * Quick-create modal opened from AgentCard.onSchedule. Scope/agent are
 * implicit from useAgentScope + initialAgentId — see ScheduleWizardModal
 * for the /schedules page entry where step-1 picks them explicitly.
 */
export function ScheduleModal({ open, onClose, initialAgentId, onCreated }: Props) {
  const { scope } = useAgentScope();
  const {
    selectedWorkspaceCode: workspaceCode,
    selectedAdAccountId: selectedAdAccountId,
    resolveWorkspaceLabel,
    resolveAdAccountLabel,
  } = useV2Scope();
  const scopedAdAccountId = scope.adAccountIds[0] || selectedAdAccountId;
  const workspaceLabel = workspaceCode ? resolveWorkspaceLabel(workspaceCode) : "Chưa chọn workspace";
  const adAccountLabel = scopedAdAccountId ? resolveAdAccountLabel(scopedAdAccountId) : "";
  const agentId = (initialAgentId ?? scope.activeAgentId) as AgentId;
  const agent = getAgentById(agentId);
  const scopeText = `${workspaceLabel}${
    scope.gameSlug ? ` / ${scope.gameSlug}` : ""
  }${adAccountLabel ? ` / ${adAccountLabel}` : ""}`;

  const [value, setValue] = useState<ScheduleFormValue>({
    name: `${agent?.displayName ?? "Agent"} run`,
    description: "",
    active: true,
    prompt: DEFAULT_PROMPT_BY_AGENT[agentId] ?? FALLBACK_DEFAULT_PROMPT,
    preset: DEFAULT_METRIC_PRESET_BY_AGENT[agentId] ?? "yesterday",
    frequency: "daily",
    runTime: "09:00",
    timezone: scope.metricWindow.timezone,
  });
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  const onChange = (patch: Partial<ScheduleFormValue>) =>
    setValue((v) => ({ ...v, ...patch }));

  const handleSubmit = async () => {
    const next: ScheduleFormErrors = {};
    if (!value.name.trim()) next.name = "Tên không được trống";
    if (!value.prompt.trim()) next.prompt = "Prompt không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      next.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (!workspaceCode || !scopedAdAccountId) {
      setTopError("Chọn workspace và ad account ở header trước.");
      return;
    }

    setSubmitting(true);
    setTopError(null);
    try {
      await createScheduleRequest({
        agent_id: agentId,
        name: value.name,
        description: value.description || undefined,
        active: value.active,
        prompt: value.prompt,
        scope: {
          workspace_code: workspaceCode,
          ad_account_id: scopedAdAccountId,
          game_name: scope.gameSlug,
          campaign_ids: scope.campaignIds,
          metric_window: { preset: value.preset, timezone: value.timezone },
        },
        frequency: value.frequency,
        run_time: value.runTime,
        timezone: value.timezone,
      });
      onCreated?.();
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
          <DialogTitle>Lập lịch agent</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-[250px_minmax(0,1fr)]">
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm md:sticky md:top-0">
            <p className="font-medium">{agent?.displayName ?? agentId}</p>
            <p className="text-xs text-muted-foreground truncate" title={`Scope: ${scopeText}`}>
              Scope: {scopeText}
            </p>
          </div>
          <ScheduleFormFields
            value={value}
            onChange={onChange}
            errors={errors}
            disabled={submitting}
          />
        </div>

        {topError && <p className="text-sm text-destructive">{topError}</p>}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Huỷ
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Đang tạo…" : "Tạo lịch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
