"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewReasoning } from "./shared/PreviewReasoning";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveSourceTargetMapping, deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { CampaignManagePreviewPayload } from "@/features/global-chat/global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewDuplicate({
  bundle,
  confirmState,
  queueGroupId,
  approvalState,
  errorMessage,
  workspaceAssets,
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

  const diff = bundle.campaignDiff?.data;
  const audit = bundle.executionPlan?.data.audit;
  const mapping = deriveSourceTargetMapping(diff, audit);
  const creativeRefs = deriveCreativeRefs(diff);
  const reasoning = bundle.reasoningBundle;

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">🔄 Source → Target Mapping</div>
          <Badge variant="outline">Duplicate</Badge>
        </div>

        {mapping ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">Source {mapping.sourceAdAccountId}</Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline">Target {mapping.targetAdAccountId}</Badge>
              {mapping.isCrossAccount ? <Badge variant="destructive">Cross-account</Badge> : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">✓ Preserved</div>
                <ul className="text-sm space-y-1">
                  {mapping.preservedFields.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">↔ Adapted</div>
                <ul className="text-sm space-y-1">
                  {mapping.adaptedFields.length === 0 ? (
                    <li className="text-muted-foreground">None</li>
                  ) : (
                    mapping.adaptedFields.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <span>{f}</span>
                        <PreviewReasoning
                          entries={reasoning?.data.entries}
                          forRef={{ kind: "field", id: diff?.source_campaign_id ?? "", field: f }}
                        />
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            {mapping.skippedEntities.length > 0 ? (
              <div className="text-xs text-muted-foreground">
                Skipped entities: {mapping.skippedEntities.join(", ")}
              </div>
            ) : null}
          </>
        ) : (
          <div className="text-sm text-muted-foreground">Diff not yet available.</div>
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
