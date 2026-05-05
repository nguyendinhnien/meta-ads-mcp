// src/features/global-chat/preview/ChatPreviewCreate.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewMinimizedSection } from "./shared/PreviewMinimizedSection";
import { summarizeRiskBadge } from "./shared/risk-severity";
import type { PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
import { deriveCreativeRefs } from "./shared/preview-derivers";
import { usePreviewState } from "./state/use-preview-state";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { WorkspaceAssets } from "./shared/preview-types";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  approvalState?: string;
  errorMessage?: string;
  workspaceAssets: WorkspaceAssets;
  // Workspace audience catalog — passed through so EditableFieldsGroups can
  // resolve `saved_audience_id` ids into human-readable names in the preview.
  audiences?: Array<{ id: string; name: string }>;
  // Inline-edit affordances inside the receipt push instructions back to
  // the chat thread instead of mutating local state.
  onSendChatMessage?: (text: string) => void;
  lastAssistantMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewCreate(props: Props) {
  const { bundle } = props;
  if (!bundle) {
    return <div className="p-4 text-sm text-muted-foreground">Waiting for preview artifacts…</div>;
  }
  return <V2Create {...props} bundle={bundle} />;
}

function V2Create({ bundle, workspaceAssets, audiences, onSendChatMessage, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const assetRefs = deriveCreativeRefs(bundle.campaignDiff?.data);

  // The user_brief intent-gate used to live here; ChatPreviewPane now
  // intercepts that case upstream and renders a pre-filled ComposerForm.
  // V2Create is reached only when the user has accepted the intent (or
  // the bundle came from composer_form / source_campaign / duplicate_source).

  return (
    <ArtifactFrame
      title="Campaign preview"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
    >
      <div className="p-3 space-y-3">
        {bundle.editable_fields ? (
          <EditableFieldsGroups
            fields={bundle.editable_fields}
            fieldErrors={previewState.fieldErrors}
            audiences={audiences}
            onSendChatMessage={onSendChatMessage}
            onEdit={previewState.editField}
            onReset={previewState.resetField}
            onLockedClick={() => {/* A3 wires StructuralChangeDialog */}}
          />
        ) : null}

        <PreviewCreativePreview
          assetRefs={assetRefs}
          workspaceAssets={workspaceAssets}
          blockedReasons={bundle.riskSummary?.blocked_reasons}
        />

        {bundle.riskSummary ? (
          <PreviewMinimizedSection
            label="Risk & validation"
            badge={summarizeRiskBadge(bundle.riskSummary)}
          >
            <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />
          </PreviewMinimizedSection>
        ) : null}

        <PreviewMinimizedSection label="Audit details">
          <PreviewAuditFooter
            previewId={bundle.previewId}
            ttlSeconds={1800}
            fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
            revision={previewState.revision}
            parentPreviewId={bundle.parent_preview_id ?? null}
            onRebuild={onRebuild}
          />
        </PreviewMinimizedSection>

      </div>
    </ArtifactFrame>
  );
}
