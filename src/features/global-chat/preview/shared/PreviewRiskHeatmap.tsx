"use client";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import type {
  CampaignManageRiskSummaryEvent,
  CampaignManageExecutionPlanEvent,
} from "@/features/global-chat/global-chat-contract";

import { severityFor, SEVERITY_EMOJI } from "./risk-severity";

interface Props {
  riskSummary?: CampaignManageRiskSummaryEvent | null;
  executionPlan?: CampaignManageExecutionPlanEvent | null;
}

export function PreviewRiskHeatmap({ riskSummary, executionPlan }: Props) {
  if (!riskSummary) {
    return (
      <section className="rounded-lg border bg-background/70 p-4 space-y-2">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Risk Assessment</div>
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <span>⚪</span>
          <span>Risk assessment pending…</span>
        </div>
      </section>
    );
  }

  const totals = riskSummary.totals;
  const reasons = riskSummary.blocked_reasons ?? [];
  const warnings = riskSummary.warnings ?? [];
  const allGreen = reasons.length === 0;

  const onlyManualConfirm =
    reasons.length === 0 ||
    (reasons.length === 1 && reasons[0] === "manual_confirm_required");
  if (onlyManualConfirm && warnings.length === 0) {
    const driftLabel = formatLabel(riskSummary.drift_status);
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-md border bg-background/70 px-3 py-2 text-xs">
        <span>{SEVERITY_EMOJI.green}</span>
        <span className="font-medium">Validation pass</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">
          {totals.campaigns} campaign{totals.campaigns === 1 ? "" : "s"}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">
          {totals.adsets} adset{totals.adsets === 1 ? "" : "s"}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">
          {totals.ads} ad{totals.ads === 1 ? "" : "s"}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">drift: {driftLabel}</span>
      </div>
    );
  }

  return (
    <section className="rounded-lg border bg-background/70 p-4 space-y-3">
      <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Risk Assessment</div>

      <div className="grid grid-cols-3 gap-3">
        <TotalsCard label="Campaigns" value={totals.campaigns} />
        <TotalsCard label="Adsets" value={totals.adsets} />
        <TotalsCard label="Ads" value={totals.ads} />
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <Badge variant="outline">Drift {formatLabel(riskSummary.drift_status)}</Badge>
        <Badge variant="outline">Threshold {formatLabel(riskSummary.threshold_profile)}</Badge>
      </div>

      <Separator />

      {allGreen ? (
        <div className="flex items-center gap-2 text-sm">
          <span>{SEVERITY_EMOJI.green}</span>
          <span className="text-muted-foreground">Validation pass — no blockers.</span>
        </div>
      ) : (
        <ul className="space-y-2 text-sm">
          {reasons.map((reason: string) => {
            const sev = severityFor(reason);
            const resolved = resolveErrorMessage(reason);
            return (
              <li key={reason} className="flex items-start gap-2">
                <span className="shrink-0">{SEVERITY_EMOJI[sev]}</span>
                <div>
                  <div className="font-medium">{resolved.message}</div>
                  {resolved.hint ? <div className="text-xs text-muted-foreground">{resolved.hint}</div> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {warnings.length > 0 ? (
        <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-2 space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-yellow-700">
            Notices (non-blocking)
          </div>
          <ul className="text-xs space-y-0.5">
            {warnings.map((w) => {
              const resolved = resolveErrorMessage(w);
              return (
                <li key={w} className="flex items-start gap-1.5">
                  <span>{SEVERITY_EMOJI.yellow}</span>
                  <span>{resolved.message}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {executionPlan?.data.blocked_reasons?.length ? (
        <div className="text-xs text-muted-foreground">
          Execution plan also flagged {executionPlan.data.blocked_reasons.length} block reason(s).
        </div>
      ) : null}
    </section>
  );
}

function TotalsCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function formatLabel(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
