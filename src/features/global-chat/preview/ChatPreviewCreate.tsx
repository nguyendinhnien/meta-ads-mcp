// src/features/global-chat/preview/ChatPreviewCreate.tsx
"use client";

import { useState } from "react";
import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { AgentContextCard, type AgentContext } from "./shared/AgentContextCard";
import { AgentIntentGate } from "./shared/AgentIntentGate";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
import { usePreviewState } from "./state/use-preview-state";
import { isV2Artifact } from "../global-chat-contract";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

const V2_ENABLED = process.env.NEXT_PUBLIC_PREVIEW_V2_ENABLED === "true";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  lastAssistantMessage?: string;
  agentContext?: AgentContext;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewCreate(props: Props) {
  const { bundle } = props;
  if (!bundle) {
    return <div className="p-4 text-sm text-muted-foreground">Waiting for preview artifacts…</div>;
  }
  if (!V2_ENABLED || !isV2Artifact(bundle)) {
    return <V1Fallback {...props} />;
  }
  return <V2Create {...props} bundle={bundle} />;
}

function V2Create({ bundle, confirmState, queueGroupId, approvalState, errorMessage, workspaceAssets, agentContext, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const [intentConfirmed, setIntentConfirmed] = useState(bundle.agent_intent?.source === "composer_form");
  const totals = bundle.riskSummary?.totals ?? { campaigns: 0, adsets: 0, ads: 0 };

  if (bundle.agent_intent && !intentConfirmed && bundle.agent_intent.source === "user_brief") {
    return (
      <ArtifactFrame
        title="CREATE PREVIEW — intent confirmation required"
        state={previewState.state}
        revision={previewState.revision}
        previewId={bundle.previewId}
        parentPreviewId={bundle.parent_preview_id ?? null}
      >
        <AgentIntentGate
          intent={bundle.agent_intent}
          totals={totals}
          onConfirm={() => setIntentConfirmed(true)}
          onRebuild={() => onRebuild?.()}
        />
      </ArtifactFrame>
    );
  }

  return (
    <ArtifactFrame
      title="CREATE PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentContextCard intent={bundle.agent_intent} context={agentContext} /> : null}
    >
      <div className="p-3 space-y-3">
        {bundle.editable_fields ? (
          <div className="space-y-2">
            {Object.entries(bundle.editable_fields).map(([path, spec]) => (
              <div key={path}>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                <FieldWidgetRenderer
                  path={path}
                  spec={spec}
                  error={previewState.fieldErrors[path]}
                  onEdit={previewState.editField}
                  onReset={previewState.resetField}
                  onLockedClick={() => {/* A3 wires StructuralChangeDialog */}}
                />
              </div>
            ))}
          </div>
        ) : null}

        <PreviewCreativePreview
          assetRefs={[]}
          workspaceAssets={workspaceAssets}
          blockedReasons={bundle.riskSummary?.blocked_reasons}
        />

        <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

        <PreviewAuditFooter
          previewId={bundle.previewId}
          ttlSeconds={1800}
          fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
          revision={previewState.revision}
          parentPreviewId={bundle.parent_preview_id ?? null}
          onRebuild={onRebuild}
        />

        <PreviewConfirmButton
          state={confirmState}
          queueGroupId={queueGroupId}
          approvalState={approvalState}
          errorMessage={errorMessage}
          onConfirm={onConfirm}
          onRetry={onRebuild}
        />
      </div>
    </ArtifactFrame>
  );
}

function V1Fallback(props: Props) {
  // Preserve previous v1 rendering path (agent_interpretation + creative preview + confirm).
  const { bundle, confirmState, queueGroupId, approvalState, errorMessage, workspaceAssets, lastAssistantMessage, onConfirm, onRebuild } = props;
  if (!bundle) return null;
  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Agent interpretation</div>
        <p className="text-sm whitespace-pre-wrap">{lastAssistantMessage ?? "No interpretation."}</p>
      </section>
      <PreviewCreativePreview assetRefs={[]} workspaceAssets={workspaceAssets} blockedReasons={bundle.riskSummary?.blocked_reasons} />
      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
      <PreviewAuditFooter previewId={bundle.previewId} ttlSeconds={1800} fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint} onRebuild={onRebuild} />
      <PreviewConfirmButton state={confirmState} queueGroupId={queueGroupId} approvalState={approvalState} errorMessage={errorMessage} onConfirm={onConfirm} onRetry={onRebuild} />
    </div>
  );
}
