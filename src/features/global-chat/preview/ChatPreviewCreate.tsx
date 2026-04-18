"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManagePreviewPayload,
} from "@/features/global-chat/global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  lastAssistantMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewCreate({
  bundle,
  confirmState,
  queueGroupId,
  approvalState,
  errorMessage,
  workspaceAssets,
  lastAssistantMessage,
  onConfirm,
  onRetry,
  onRebuild,
}: Props) {
  if (!bundle) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Waiting for preview artifacts…
      </div>
    );
  }

  const interpretation = bundle.agentInterpretation?.data;
  const diff = bundle.campaignDiff?.data;
  const creativeRefs = deriveCreativeRefs(diff);

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">📝 Agent Interpretation</div>
          <Badge variant="outline">Create</Badge>
        </div>

        {interpretation ? (
          <>
            <p className="text-sm">{interpretation.summary}</p>

            {interpretation.parsed_fields.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {interpretation.parsed_fields.map((f) => (
                  <li key={f.label} className="flex items-center gap-2">
                    <span className="font-medium">{f.label}:</span>
                    <span>{f.value}</span>
                    {f.confidence === "assumed" ? (
                      <Badge variant="secondary" className="text-xs">Assumed</Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {interpretation.missing_info.length > 0 ? (
              <div className="rounded-md border border-yellow-500/50 bg-yellow-500/10 p-3 space-y-1 text-sm">
                <div className="font-medium">⚠ Thiếu info</div>
                <ul className="text-xs space-y-0.5">
                  {interpretation.missing_info.map((mi, idx) => (
                    <li key={idx}>
                      {mi.field}
                      {mi.default_used ? <span className="text-muted-foreground"> (default: {mi.default_used})</span> : null}
                      {mi.question ? <span className="text-muted-foreground"> — {mi.question}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-md border border-yellow-500/30 bg-yellow-500/5 p-3 space-y-1 text-sm">
            <div className="text-xs font-medium text-yellow-700">⚠ Agent interpretation chưa arrive — fallback dùng text message</div>
            <p className="whitespace-pre-wrap">{lastAssistantMessage ?? "No message available."}</p>
          </div>
        )}
      </section>

      <PreviewCreativePreview
        assetRefs={creativeRefs}
        workspaceAssets={workspaceAssets}
        blockedReasons={bundle.riskSummary?.blocked_reasons}
      />

      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

      <Separator />

      <PreviewConfirmButton
        state={confirmState}
        queueGroupId={queueGroupId}
        approvalState={approvalState}
        errorMessage={errorMessage}
        onConfirm={onConfirm}
        onRetry={onRetry}
      />

      <PreviewAuditFooter
        previewId={bundle.previewId}
        ttlSeconds={1800}
        fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
        onRebuild={onRebuild}
      />
    </div>
  );
}
