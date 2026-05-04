"use client";

import { CheckCircle2Icon, ExternalLinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CampaignManagePreviewPayload } from "../../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload;
  queueGroupId: number;
  approvalState?: string;
  // Needed to build the approval-workflow URL: the list page filters by
  // workspaceCode + adAccountId + a date range, then InfoModal opens for
  // the matching idQueueGroup row. Both should always be present in chat
  // shell scope; the link button hides if either is missing.
  workspaceCode?: string;
  adAccountId?: string;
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

// Shown after the preview has been published to the queue — replaces the
// workspace field list with a confirmation summary. A2 scope: one-way,
// cannot un-publish from here; the user moves on via chat or New chat.
export function PreviewPublishedCard({ bundle, queueGroupId, approvalState, workspaceCode, adAccountId }: Props) {
  const totals = bundle.riskSummary?.totals ?? { campaigns: 0, adsets: 0, ads: 0 };
  const approval = approvalState ? APPROVAL_LABEL[approvalState] ?? approvalState : "Queued";
  const queueUrl = workspaceCode && adAccountId
    ? buildQueueUrl(workspaceCode, adAccountId, queueGroupId)
    : null;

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
