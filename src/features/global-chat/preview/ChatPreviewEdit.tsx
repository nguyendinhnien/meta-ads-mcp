// src/features/global-chat/preview/ChatPreviewEdit.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { AgentContextCard, type AgentContext } from "./shared/AgentContextCard";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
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
  agentContext?: AgentContext;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewEdit(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  if (!V2_ENABLED || !isV2Artifact(bundle)) return <V1Fallback {...props} />;
  return <V2Edit {...props} bundle={bundle} />;
}

function V2Edit({ bundle, confirmState, queueGroupId, approvalState, errorMessage, agentContext, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const changed = bundle.campaignDiff?.data.changed_fields ?? [];

  return (
    <ArtifactFrame
      title="EDIT PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentContextCard intent={bundle.agent_intent} context={agentContext} /> : null}
    >
      <div className="p-3 space-y-3">
        {bundle.editable_fields ? (
          <EditableFieldsGroups
            fields={bundle.editable_fields}
            fieldErrors={previewState.fieldErrors}
            changedPaths={changed}
            onEdit={previewState.editField}
            onReset={previewState.resetField}
            onLockedClick={() => {/* A3 */}}
          />
        ) : null}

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

function V1Fallback({ bundle, confirmState, queueGroupId, approvalState, errorMessage, onConfirm, onRebuild }: Props) {
  if (!bundle) return null;
  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
      <PreviewAuditFooter previewId={bundle.previewId} ttlSeconds={1800} fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint} onRebuild={onRebuild} />
      <PreviewConfirmButton state={confirmState} queueGroupId={queueGroupId} approvalState={approvalState} errorMessage={errorMessage} onConfirm={onConfirm} onRetry={onRebuild} />
    </div>
  );
}
