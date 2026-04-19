// src/features/global-chat/preview/ChatPreviewDuplicate.tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { AgentContextCard, type AgentContext } from "./shared/AgentContextCard";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { FieldWidgetRenderer } from "./widgets/FieldWidgetRenderer";
import { usePreviewState } from "./state/use-preview-state";
import { isV2Artifact } from "../global-chat-contract";
import type { CampaignManagePreviewPayload, EditableFieldSpec } from "../global-chat-contract";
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

function tierOf(spec: EditableFieldSpec): "preserved" | "adapted" | "structural" {
  if (spec.lock_reason === "edit_via_chat") return "preserved";
  if (spec.lock_reason === "auto_generated") return "preserved";
  if (spec.lock_reason === "structural_field") return "structural";
  return "adapted";
}

export function ChatPreviewDuplicate(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  if (!V2_ENABLED || !isV2Artifact(bundle)) return <V1Fallback {...props} />;
  return <V2Duplicate {...props} bundle={bundle} />;
}

function V2Duplicate({ bundle, confirmState, queueGroupId, approvalState, errorMessage, agentContext, onConfirm, onRebuild }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const fields = Object.entries(bundle.editable_fields ?? {});
  const groups = {
    preserved: fields.filter(([, s]) => tierOf(s) === "preserved"),
    adapted: fields.filter(([, s]) => tierOf(s) === "adapted"),
    structural: fields.filter(([, s]) => tierOf(s) === "structural"),
  };
  const ambiguities = bundle.agent_intent?.ambiguities ?? [];

  return (
    <ArtifactFrame
      title="DUPLICATE PREVIEW · Workspace"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      intentSlot={bundle.agent_intent ? <AgentContextCard intent={bundle.agent_intent} context={agentContext} /> : null}
    >
      <div className="p-3 space-y-4">
        {groups.preserved.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">✓ Preserved (pattern — read-only)</div>
            <ul className="text-sm space-y-1 font-mono">
              {groups.preserved.map(([path, spec]) => (
                <li key={path}>
                  <span className="text-muted-foreground">{path}: </span>
                  <span>{String(spec.current_value ?? spec.agent_suggested_value ?? "")}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {groups.adapted.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">↔ Adapted (inline editable)</div>
            <div className="space-y-2">
              {groups.adapted.map(([path, spec]) => (
                <div key={path}>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                  <FieldWidgetRenderer
                    path={path}
                    spec={spec}
                    error={previewState.fieldErrors[path]}
                    onEdit={previewState.editField}
                    onReset={previewState.resetField}
                    onLockedClick={() => {/* A3 */}}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {groups.structural.length > 0 ? (
          <section className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">🔒 Structural (adapted — re-preview to change)</div>
            <div className="space-y-2">
              {groups.structural.map(([path, spec]) => (
                <div key={path}>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{path}</div>
                  <FieldWidgetRenderer
                    path={path}
                    spec={spec}
                    onEdit={previewState.editField}
                    onReset={previewState.resetField}
                    onLockedClick={() => {/* A3 */}}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {ambiguities.length > 0 ? (
          <section className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-yellow-700">⚠ Needs decision (agent không tự quyết)</div>
            <ul className="text-sm space-y-1">
              {ambiguities.map((a, i) => (
                <li key={i}>
                  <span className="font-mono text-xs">{a.field}</span>: {a.question}
                </li>
              ))}
            </ul>
            <div className="text-[10px] text-muted-foreground">Override via chat.</div>
          </section>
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
