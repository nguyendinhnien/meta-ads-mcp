"use client";

import { useState, useEffect } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import { useAgentScope } from "../lib/use-agent-scope";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import type { WorkspaceConfig } from "@/lib/types";
import { createScheduleRequest } from "../lib/schedule-mutations";
import { isValidIanaTimezone } from "../lib/schedule-serializer";
import { getAgentById } from "../lib/agent-catalog";
import { GameChip, AdAccountChip } from "./ScopeChipPopovers";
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

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const SCHEDULABLE_AGENTS: AgentId[] = ["daily_ua_manager", "budget_autopilot"];

export function ScheduleWizardModal({ open, onClose, onCreated }: Props) {
  const { scope } = useAgentScope();
  const { keys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();

  const initialAgent: AgentId = SCHEDULABLE_AGENTS.includes(scope.activeAgentId as AgentId)
    ? (scope.activeAgentId as AgentId)
    : "daily_ua_manager";

  const [step, setStep] = useState<1 | 2>(1);
  const [agentId, setAgentId] = useState<AgentId>(initialAgent);
  // Track whether user manually edited prompt/preset — if untouched, switching
  // agent radio re-prefills with that agent's default. If user typed in the
  // prompt, we leave their text alone.
  const [promptDirty, setPromptDirty] = useState(false);
  const [presetDirty, setPresetDirty] = useState(false);
  const [value, setValue] = useState<ScheduleFormValue>(() => ({
    name: "",
    description: "",
    active: true,
    prompt: DEFAULT_PROMPT_BY_AGENT[initialAgent] ?? FALLBACK_DEFAULT_PROMPT,
    preset: DEFAULT_METRIC_PRESET_BY_AGENT[initialAgent] ?? "yesterday",
    frequency: "daily",
    runTime: "09:00",
    timezone: scope.metricWindow.timezone || "Asia/Ho_Chi_Minh",
  }));
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);
  const [workspaceList, setWorkspaceList] = useState<WorkspaceConfig[]>([]);

  const defaultWorkspaceCode = keys?.workspace?.workspaceCode ?? "";
  const [selectedWorkspaceCode, setSelectedWorkspaceCode] = useState(defaultWorkspaceCode);

  useEffect(() => {
    if (!open) return;
    getListWorkspaces({ position: "team", limit: 9999 }).then((res) => {
      const list: WorkspaceConfig[] = (res?.workspaces ?? [])
        .filter((w: WorkspaceConfig) => w.isActive)
        .sort((a: WorkspaceConfig, b: WorkspaceConfig) => a.name.localeCompare(b.name));
      setWorkspaceList(list);
      if (!selectedWorkspaceCode && list[0]) {
        setSelectedWorkspaceCode(list[0].workspaceCode);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const workspaceCode = selectedWorkspaceCode || defaultWorkspaceCode;
  const workspaceName =
    workspaceList.find((w) => w.workspaceCode === workspaceCode)?.name ?? workspaceCode;
  const adAccountId = scope.adAccountIds[0];
  const canAdvance = Boolean(workspaceCode && adAccountId);

  const handleAgentChange = (id: AgentId) => {
    setAgentId(id);
    setValue((v) => ({
      ...v,
      prompt: promptDirty
        ? v.prompt
        : DEFAULT_PROMPT_BY_AGENT[id] ?? FALLBACK_DEFAULT_PROMPT,
      preset: presetDirty
        ? v.preset
        : DEFAULT_METRIC_PRESET_BY_AGENT[id] ?? "yesterday",
    }));
  };

  const handleFormChange = (patch: Partial<ScheduleFormValue>) => {
    if ("prompt" in patch) setPromptDirty(true);
    if ("preset" in patch) setPresetDirty(true);
    setValue((v) => ({ ...v, ...patch }));
  };

  const handleSubmit = async () => {
    const nextErrors: ScheduleFormErrors = {};
    if (!value.name.trim()) nextErrors.name = "Tên không được trống";
    if (!value.prompt.trim()) nextErrors.prompt = "Prompt không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      nextErrors.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!workspaceCode || !adAccountId) {
      setTopError("Workspace hoặc ad account chưa chọn.");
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
          ad_account_id: adAccountId,
          game_name: scope.gameSlug,
          campaign_ids: scope.campaignIds,
          metric_window: { preset: value.preset, timezone: value.timezone },
        },
        frequency: value.frequency,
        run_time: value.runTime,
        timezone: value.timezone,
      });
      onCreated();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Lập lịch — {step === 1 ? "Bước 1: Agent + Scope" : "Bước 2: Chi tiết lịch"}
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label>Agent</Label>
              <div className="grid gap-2 mt-1">
                {SCHEDULABLE_AGENTS.map((id) => {
                  const a = getAgentById(id);
                  return (
                    <label
                      key={id}
                      className="flex items-center gap-2 rounded border border-input p-2 cursor-pointer hover:bg-muted/40"
                    >
                      <input
                        type="radio"
                        name="agent"
                        checked={agentId === id}
                        onChange={() => handleAgentChange(id)}
                      />
                      <span className="text-sm font-medium">
                        {a?.displayName ?? id}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <Label htmlFor="wizard-workspace">Workspace</Label>
              <select
                id="wizard-workspace"
                value={selectedWorkspaceCode}
                onChange={(e) => setSelectedWorkspaceCode(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {workspaceList.length === 0 && (
                  <option value={defaultWorkspaceCode}>
                    {(keys?.workspace?.name ?? defaultWorkspaceCode) || "Đang tải…"}
                  </option>
                )}
                {workspaceList.map((w) => (
                  <option key={w.workspaceCode} value={w.workspaceCode}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Scope</Label>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <GameChip />
                <AdAccountChip />
              </div>
              {!adAccountId && (
                <p className="mt-1 text-xs text-destructive">
                  Cần chọn 1 ad account để tiếp tục.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-medium">{getAgentById(agentId)?.displayName ?? agentId}</p>
              <p className="text-xs text-muted-foreground">
                Scope: {workspaceName}
                {scope.gameSlug ? ` / ${scope.gameSlug}` : ""}
                {` / ${adAccountId}`}
              </p>
            </div>
            <ScheduleFormFields
              value={value}
              onChange={handleFormChange}
              errors={errors}
              disabled={submitting}
            />
          </>
        )}

        {topError && <p className="text-sm text-destructive">{topError}</p>}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Huỷ
          </Button>
          {step === 1 ? (
            <Button onClick={() => setStep(2)} disabled={!canAdvance}>
              Tiếp
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                Quay lại
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Đang tạo…" : "Tạo lịch"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
