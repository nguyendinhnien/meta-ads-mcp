"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewReasoning } from "./shared/PreviewReasoning";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManagePreviewPayload,
  CampaignManageReasoningBundleEvent,
} from "@/features/global-chat/global-chat-contract";

const CREATIVE_FIELDS = new Set(["creative_ref", "text_payload"]);

type ReasoningEntries = CampaignManageReasoningBundleEvent["data"]["entries"];
type WorkspaceAssets = Array<{ code: string; name: string; type: string }>;

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewEdit({
  bundle,
  confirmState,
  queueGroupId,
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
  const risk = bundle.riskSummary;
  const execution = bundle.executionPlan;
  const reasoning = bundle.reasoningBundle;
  const changedFields = diff?.changed_fields ?? [];
  const needsCreative =
    changedFields.some((f) => CREATIVE_FIELDS.has(f)) ||
    (risk?.blocked_reasons ?? []).includes("creative_change");
  const creativeRefs = needsCreative ? deriveCreativeRefs(diff, execution?.data) : [];

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">🎯 What Changed</div>
          <Badge variant="outline">Edit</Badge>
        </div>

        {diff ? (
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Campaign {diff.source_campaign_id}</div>
              <ChangedFieldList
                patch={diff.campaign_patch as Record<string, unknown> | undefined}
                refKind="campaign"
                refId={diff.source_campaign_id}
                reasoningEntries={reasoning?.data.entries}
              />
            </div>

            {(diff.adset_patches ?? []).map((ap) => (
              <div key={ap.source_adset_id} className="pl-4 border-l-2 border-muted">
                <div className="text-xs text-muted-foreground mb-1">Adset {ap.source_adset_id} — {ap.action}</div>
                <ChangedFieldList
                  patch={ap.fields as Record<string, unknown> | undefined}
                  refKind="adset"
                  refId={ap.source_adset_id}
                  reasoningEntries={reasoning?.data.entries}
                />
              </div>
            ))}

            {(diff.ad_patches ?? []).map((ap) => (
              <div key={ap.source_ad_id} className="pl-8 border-l-2 border-muted">
                <div className="text-xs text-muted-foreground mb-1">Ad {ap.source_ad_id} — {ap.action}</div>
                <ChangedFieldList
                  patch={ap.fields as Record<string, unknown> | undefined}
                  refKind="ad"
                  refId={ap.source_ad_id}
                  reasoningEntries={reasoning?.data.entries}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">No diff yet.</div>
        )}
      </section>

      {needsCreative ? (
        <PreviewCreativePreview
          assetRefs={creativeRefs}
          workspaceAssets={workspaceAssets}
          blockedReasons={risk?.blocked_reasons}
        />
      ) : null}

      <PreviewRiskHeatmap riskSummary={risk} executionPlan={execution} />

      <Separator />

      <PreviewConfirmButton
        state={confirmState}
        queueGroupId={queueGroupId}
        errorMessage={errorMessage}
        onConfirm={onConfirm}
        onRetry={onRetry}
      />

      <PreviewAuditFooter
        previewId={bundle.previewId}
        ttlSeconds={execution?.data.audit ? 1800 : undefined}
        fingerprint={execution?.data.audit?.payload_fingerprint}
        onRebuild={onRebuild}
      />
    </div>
  );
}

function ChangedFieldList({
  patch,
  refKind: _refKind,
  refId,
  reasoningEntries,
}: {
  patch: Record<string, unknown> | undefined;
  refKind: "campaign" | "adset" | "ad";
  refId: string;
  reasoningEntries?: ReasoningEntries;
}) {
  const entries = Object.entries(patch ?? {});
  if (entries.length === 0)
    return <div className="text-xs text-muted-foreground">No field-level change.</div>;
  return (
    <ul className="space-y-1">
      {entries.map(([field, value]) => (
        <li key={field} className="flex items-center gap-2 text-sm">
          <span className="font-medium">{field}:</span>
          <span className="font-mono text-xs">
            {typeof value === "object" ? JSON.stringify(value) : String(value)}
          </span>
          <PreviewReasoning
            entries={reasoningEntries}
            forRef={{ kind: "field", id: refId, field }}
          />
        </li>
      ))}
    </ul>
  );
}
