// src/features/global-chat/preview/ChatPreviewEdit.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewMinimizedSection } from "./shared/PreviewMinimizedSection";
import { summarizeRiskBadge } from "./shared/risk-severity";
import type { PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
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
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewEdit(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  return <V2Edit {...props} bundle={bundle} />;
}

function V2Edit({ bundle, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const changed = bundle.campaignDiff?.data.changed_fields ?? [];

  return (
    <ArtifactFrame
      title="Campaign edit preview"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      instruction="Review changes giúp em. OK thì Publish, muốn chỉnh thêm nhắn qua chat."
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
