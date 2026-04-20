"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PublishConfirmModal({ bundle, open, onConfirm, onCancel }: Props) {
  const totals = bundle?.riskSummary?.totals;
  const adAccount = bundle?.executionPlan?.data.audit?.target_ad_account_id;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publish preview này lên queue?</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 text-sm py-2">
          {totals ? (
            <div>
              <span className="font-medium">{totals.campaigns} campaigns</span>
              {" · "}
              <span className="font-medium">{totals.adsets} adsets</span>
              {" · "}
              <span className="font-medium">{totals.ads} ads</span>
            </div>
          ) : null}
          {adAccount ? (
            <div>
              Ad account: <code className="font-mono text-xs">{adAccount}</code>
            </div>
          ) : null}
          <div className="text-muted-foreground">Estimated duration: ~30s.</div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>Hủy</Button>
          <Button onClick={onConfirm}>Xác nhận publish</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
