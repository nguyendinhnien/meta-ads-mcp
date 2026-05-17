"use client";

import { useMemo, useState } from "react";
import { CheckCircle2Icon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CampaignManagePreviewPayload } from "../../global-chat-contract";
import { DuplicateAdsetWizard } from "../DuplicateAdsetWizard";
import {
  collectAdsetDuplicateRefsFromBundle,
  deriveDuplicateCampaignQuery,
  type DuplicateAdsetRef,
} from "../duplicate-adset-intent";

interface Props {
  bundle: CampaignManagePreviewPayload;
  queueGroupId: number;
  approvalState?: string;
  // Optional FE scope fallback for queue deeplink when BE doesn't emit
  // canonical queue_url / workspace_code / ad_account_id in queue_result.
  workspaceCode?: string;
  adAccountId?: string;
  onSendChatMessage?: (text: string) => void;
}

const APPROVAL_LABEL: Record<string, string> = {
  auto: "Auto-approved",
  approved: "Approved",
  rejected: "Rejected",
  pending: "Pending approval",
};

// 90-day window matches header.tsx defaultFromDate so the queue lands inside
// the list's required from/to filter on first render.
function buildQueueUrl(workspaceCode: string, adAccountId: string, queueGroupId: number) {
  const today = new Date();
  const fromDate = new Date(today);
  fromDate.setDate(today.getDate() - 90);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const params = new URLSearchParams({
    workspaceCode,
    adAccountId,
    from: fmt(fromDate),
    to: fmt(today),
    idQueueGroup: String(queueGroupId),
  });
  return `/fb/approval-workflow/?${params.toString()}`;
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

// Shown after the preview has been published to the queue — replaces the
// workspace field list with a confirmation summary. A2 scope: one-way,
// cannot un-publish from here; the user moves on via chat or New chat.
export function PreviewPublishedCard({
  bundle,
  queueGroupId,
  approvalState,
  workspaceCode,
  adAccountId,
  onSendChatMessage,
}: Props) {
  const totals = bundle.riskSummary?.totals ?? { campaigns: 0, adsets: 0, ads: 0 };
  const approval = approvalState ? APPROVAL_LABEL[approvalState] ?? approvalState : "Queued";
  const queueResult = bundle.queueResult;
  const sourceRef = bundle.executionPlan?.data.audit.source_ref;
  const canonicalQueueUrl = asNonEmptyString(queueResult?.queue_url);
  const queueWorkspaceCode =
    asNonEmptyString(queueResult?.workspace_code)
    ?? sourceRef?.workspace_code
    ?? workspaceCode;
  const queueAdAccountId =
    asNonEmptyString(queueResult?.ad_account_id)
    ?? sourceRef?.ad_account_id
    ?? adAccountId;
  const queueUrl = canonicalQueueUrl ?? (
    queueWorkspaceCode && queueAdAccountId
      ? buildQueueUrl(queueWorkspaceCode, queueAdAccountId, queueGroupId)
      : null
  );
  const [duplicateSource, setDuplicateSource] = useState<DuplicateAdsetRef | null>(null);
  const campaignQuery = useMemo(() => deriveDuplicateCampaignQuery(bundle), [bundle]);
  const adsetDuplicateRefs = useMemo(
    () => collectAdsetDuplicateRefsFromBundle(bundle),
    [bundle],
  );
  const canDuplicateAdset = Boolean(onSendChatMessage && adsetDuplicateRefs.length > 0);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex flex-col items-center gap-2">
        <CheckCircle2Icon className="h-10 w-10 text-green-600" />
        <div className="text-lg font-semibold">Campaign đã submit</div>
        <div className="text-xs text-muted-foreground">
          Queue group <code className="font-mono">#{queueGroupId}</code>
        </div>
        <Badge variant="outline" className="text-[10px] font-mono">{approval}</Badge>
      </div>

      <div className="w-full max-w-xs rounded-md border bg-muted/30 p-3 text-left text-xs">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Published preview
        </div>
        <dl className="space-y-1">
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Campaigns</dt>
            <dd className="font-medium">{totals.campaigns}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Adsets</dt>
            <dd className="font-medium">{totals.adsets}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Ads</dt>
            <dd className="font-medium">{totals.ads}</dd>
          </div>
          <div className="mt-2 flex justify-between gap-2 border-t pt-1.5">
            <dt className="text-muted-foreground">Preview</dt>
            <dd className="font-mono text-[10px] truncate" title={bundle.previewId}>
              {bundle.previewId.length > 20 ? `${bundle.previewId.slice(0, 20)}…` : bundle.previewId}
            </dd>
          </div>
        </dl>
      </div>

      {canDuplicateAdset ? (
        <div className="w-full max-w-xs rounded-md border bg-background p-3 text-left text-xs">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Adset actions
          </div>
          <div className="space-y-1.5">
            {adsetDuplicateRefs.map((ref) => {
              const canOpen = Boolean(ref.source_adset_id && ref.source_campaign_id);
              const label = canOpen
                ? `Duplicate adset #${ref.index + 1}`
                : `Missing source id for adset #${ref.index + 1}`;
              return (
                <Button
                  key={ref.index}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canOpen}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    if (canOpen) setDuplicateSource(ref);
                  }}
                  className="w-full justify-start gap-1.5 text-xs"
                >
                  <CopyIcon className="h-3.5 w-3.5" />
                  <span className="truncate">{ref.name ?? `Adset #${ref.index + 1}`}</span>
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      {duplicateSource ? (
        <DuplicateAdsetWizard
          open={Boolean(duplicateSource)}
          onOpenChange={(open) => {
            if (!open) setDuplicateSource(null);
          }}
          source={duplicateSource}
          workspaceCode={sourceRef?.workspace_code ?? workspaceCode}
          adAccountId={sourceRef?.ad_account_id ?? adAccountId}
          campaignQuery={campaignQuery}
          onSubmitIntent={(message) => onSendChatMessage?.(message)}
        />
      ) : null}

      {queueUrl && (
        <Button asChild variant="outline" size="sm" className="gap-1">
          <a href={queueUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon className="h-3.5 w-3.5" />
            Xem queue #{queueGroupId}
          </a>
        </Button>
      )}

      <p className="max-w-xs text-[11px] text-muted-foreground">
        Muốn tạo campaign khác? Nhắn em trong chat hoặc click <code className="font-mono text-[10px]">+ New Chat</code>.
      </p>
    </div>
  );
}
