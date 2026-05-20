// src/features/global-chat/preview/ChatPreviewEdit.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewMinimizedSection } from "./shared/PreviewMinimizedSection";
import { summarizeRiskBadge } from "./shared/risk-severity";
import type { PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { EditableFieldsGroups } from "./shared/EditableFieldsGroups";
import { DuplicateAdsetWizard } from "./DuplicateAdsetWizard";
import {
  collectAdsetDuplicateRefsFromBundle,
  deriveDuplicateCampaignQuery,
  type DuplicateAdsetCampaignQuery,
  type DuplicateAdsetRef,
} from "./duplicate-adset-intent";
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
  onSendChatMessage?: (text: string) => void;
}

function readString(record: Record<string, unknown> | undefined, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

function readNumber(record: Record<string, unknown> | undefined, ...keys: string[]): number | undefined {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return undefined;
}

function readDuplicateUiAction(bundle: CampaignManagePreviewPayload): {
  source: DuplicateAdsetRef | null;
  workspaceCode?: string;
  adAccountId?: string;
  campaignQuery?: DuplicateAdsetCampaignQuery;
  targetCampaignId?: string;
} | null {
  const action = bundle.ui_action;
  if (action?.type !== "open_duplicate_adset_wizard") return null;
  const source = action.source;
  const campaignQuery = action.campaign_query;
  const sourceAdsetId = readString(source, "source_adset_id", "adset_id", "id");
  const sourceCampaignId = readString(source, "source_campaign_id", "campaign_id");
  if (!sourceAdsetId || !sourceCampaignId) return null;
  const indexValue = source?.index;
  const budgetStrategy = readString(campaignQuery, "budgetStrategy", "budget_strategy");
  const targetCampaignId = readString(action, "target_campaign_id");

  return {
    source: {
      index: typeof indexValue === "number" && Number.isFinite(indexValue) ? indexValue : 0,
      source_adset_id: sourceAdsetId,
      source_campaign_id: sourceCampaignId,
      name: readString(source, "name", "adset_name"),
      daily_budget: readNumber(source, "daily_budget", "dailyBudget"),
      status: source?.status,
      audience: readString(source, "audience", "audience_name", "saved_audience_id"),
    },
    workspaceCode: readString(campaignQuery, "workspace_code", "workspaceCode"),
    adAccountId: readString(campaignQuery, "ad_account_id", "adAccountId"),
    campaignQuery: {
      platform: readString(campaignQuery, "platform"),
      gameId: readString(campaignQuery, "gameId", "game_id"),
      budgetStrategy: budgetStrategy === "campaign" || budgetStrategy === "adset"
        ? budgetStrategy
        : undefined,
    },
    targetCampaignId,
  };
}

export function ChatPreviewEdit(props: Props) {
  const { bundle } = props;
  if (!bundle) return <div className="p-4 text-sm text-muted-foreground">Waiting…</div>;
  return <V2Edit {...props} bundle={bundle} />;
}

function V2Edit({ bundle, onRebuild, onSendChatMessage }: Props & { bundle: CampaignManagePreviewPayload }) {
  const previewState = usePreviewState(bundle);
  const changed = bundle.campaignDiff?.data.changed_fields ?? [];
  const [duplicateSource, setDuplicateSource] = useState<DuplicateAdsetRef | null>(null);
  const [handledUiActionKey, setHandledUiActionKey] = useState<string | null>(null);
  const sourceRef = bundle.executionPlan?.data.audit.source_ref;
  const sourceCampaignId = bundle.campaignDiff?.data.source_campaign_id ?? sourceRef?.campaign_platform_id;
  const sourceCampaignCode = sourceRef?.campaign_code ?? bundle.campaign_code;
  const campaignQuery = useMemo(() => deriveDuplicateCampaignQuery(bundle), [bundle]);
  const duplicateUiAction = useMemo(() => readDuplicateUiAction(bundle), [bundle]);
  const adsetDuplicateRefs = useMemo(
    () => collectAdsetDuplicateRefsFromBundle(bundle),
    [bundle],
  );
  const uiActionKey = duplicateUiAction?.source
    ? [
        bundle.previewId,
        bundle.revision ?? "",
        duplicateUiAction.source.source_adset_id,
        duplicateUiAction.source.source_campaign_id,
      ].join(":")
    : null;

  useEffect(() => {
    if (!onSendChatMessage || !duplicateUiAction?.source || !uiActionKey) return;
    if (handledUiActionKey === uiActionKey) return;
    setDuplicateSource(duplicateUiAction.source);
    setHandledUiActionKey(uiActionKey);
  }, [duplicateUiAction, handledUiActionKey, onSendChatMessage, uiActionKey]);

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
            adsetDuplicateRefs={adsetDuplicateRefs}
            onDuplicateAdset={onSendChatMessage ? setDuplicateSource : undefined}
            campaignId={sourceCampaignId}
            campaignCode={sourceCampaignCode}
            workspaceCode={sourceRef?.workspace_code}
            adAccountId={sourceRef?.ad_account_id}
          />
        ) : null}

        {duplicateSource ? (
          <DuplicateAdsetWizard
            open={Boolean(duplicateSource)}
            onOpenChange={(open) => {
              if (!open) setDuplicateSource(null);
            }}
            source={duplicateSource}
            workspaceCode={duplicateUiAction?.workspaceCode ?? sourceRef?.workspace_code}
            adAccountId={duplicateUiAction?.adAccountId ?? sourceRef?.ad_account_id}
            campaignQuery={duplicateUiAction?.campaignQuery ?? campaignQuery}
            targetCampaignId={duplicateUiAction?.targetCampaignId}
            onSubmitIntent={(message) => onSendChatMessage?.(message)}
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
