"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { useKeys } from "@/providers/keys-provider";
import {
  canApprovePrinciple,
  canManagePrincipleLifecycle,
} from "@/lib/hooks/use-principle-approval";
import type {
  Principle,
  PrincipleHistory,
} from "@/lib/types/principle";
import { DiffSideBySide } from "./DiffSideBySide";
import { HistoryTimeline } from "./HistoryTimeline";
import { LifecycleActionButton } from "./LifecycleActionButton";
import { SkeletonLoading } from "./SkeletonLoading";
import { VI_LABELS, approvalStatusLabel, domainLabel } from "./strings";

type PreviousSnapshot = {
  principle_text: string;
  domain: Principle["domain"];
  caveat_inline: string | null;
};

function extractPrevious(
  current: Principle,
  history: PrincipleHistory | null,
): PreviousSnapshot {
  // History returns newest-first. The pending edit is current row; the
  // previous version is versions[1] if present (versions[0] = current row).
  // Fallback: if only one version exists, no diff target → mirror current
  // (renders as unchanged on every field).
  const previous = history?.versions?.[1]?.snapshot;
  if (previous && typeof previous === "object") {
    const snap = previous as Record<string, unknown>;
    return {
      principle_text: String(snap.principle_text ?? ""),
      domain: (snap.domain ?? current.domain) as Principle["domain"],
      caveat_inline:
        snap.caveat_inline === null || snap.caveat_inline === undefined
          ? null
          : String(snap.caveat_inline),
    };
  }
  return {
    principle_text: current.principle_text,
    domain: current.domain,
    caveat_inline: current.caveat_inline,
  };
}

export function PrincipleReviewPage({ id }: { id: string }) {
  const router = useRouter();
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const {
    isLoading,
    getPrinciple,
    getPrincipleHistory,
    approvePrinciple,
    rejectPrinciple,
    requestChangesPrinciple,
  } = useApiPrinciple();

  const [principle, setPrinciple] = useState<Principle | null>(null);
  const [history, setHistory] = useState<PrincipleHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState("");
  const [changesComment, setChangesComment] = useState("");
  const [openReject, setOpenReject] = useState(false);
  const [openChanges, setOpenChanges] = useState(false);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, h] = await Promise.all([
        getPrinciple(id),
        getPrincipleHistory(id),
      ]);
      if (cancelled) return;
      if ("error" in p && p.error) {
        toast.error(p.error || VI_LABELS.toast_error_generic);
      } else if (p.principle) {
        setPrinciple(p.principle);
      }
      if (!("error" in h) || !h.error) {
        if (h.history) setHistory(h.history);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Page allowed for governance roles (admin/L1/L2) per BE require_role.
  // Legacy permission.admin === 1 kept as fallback for users whose
  // governance membership hasn't been provisioned yet — BE remains the
  // source of truth, this is a UX gate.
  const canAccess =
    canManagePrincipleLifecycle(userInfo?.governanceRole) ||
    userInfo?.permission?.admin === 1;
  if (!userInfo || !canAccess) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">403</h1>
        </div>
      </div>
    );
  }

  if (loading) return <SkeletonLoading />;

  if (!principle) {
    return (
      <div className="p-10 text-center">{VI_LABELS.toast_error_generic}</div>
    );
  }

  const canApprove = canApprovePrinciple(principle, userInfo.userCode);
  const previous = extractPrevious(principle, history);

  const handleApprove = async () => {
    setActing(true);
    const res = await approvePrinciple(principle.id);
    setActing(false);
    if (res?.result !== "success") {
      // BE 409 with detail.type === "SELF_APPROVAL_BLOCKED" surfaces here
      // when the 2-person gate flag is on (default off post 2026-05-06).
      // extractErrorMessage unwraps to the type string when no message is
      // provided — map it to a friendly toast instead of "SELF_APPROVAL_BLOCKED".
      const message =
        res?.error === "SELF_APPROVAL_BLOCKED"
          ? VI_LABELS.toast_self_approval_blocked
          : res?.error || VI_LABELS.toast_error_generic;
      toast.error(message);
      return;
    }
    toast.success(VI_LABELS.toast_approve_success);
    router.push("/knowledge/principles");
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    setActing(true);
    const res = await rejectPrinciple(principle.id, rejectReason.trim());
    setActing(false);
    if (res?.result !== "success") {
      toast.error(res?.error || VI_LABELS.toast_error_generic);
      return;
    }
    toast.success(VI_LABELS.toast_reject_success);
    setOpenReject(false);
    router.push("/knowledge/principles");
  };

  const handleRequestChanges = async () => {
    if (!changesComment.trim()) return;
    setActing(true);
    const res = await requestChangesPrinciple(principle.id, changesComment.trim());
    setActing(false);
    if (res?.result !== "success") {
      toast.error(res?.error || VI_LABELS.toast_error_generic);
      return;
    }
    toast.success(VI_LABELS.toast_request_changes_success);
    setOpenChanges(false);
    router.push("/knowledge/principles");
  };

  return (
    <div className="mx-4 mb-4 max-w-5xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{VI_LABELS.page_title_review}</h1>
        <div className="flex items-center gap-2">
          <HistoryTimeline history={history} />
          <LifecycleActionButton
            principle={principle}
            governanceRole={userInfo.governanceRole}
            permissionAdmin={userInfo.permission?.admin}
            onSuccess={() => router.push("/knowledge/principles")}
          />
        </div>
      </div>

      <div className="text-muted-foreground text-sm">
        {VI_LABELS.field_status}:{" "}
        <span className="font-medium">
          {approvalStatusLabel(principle.approval_status)}
        </span>{" "}
        · {VI_LABELS.field_domain}:{" "}
        <span className="font-medium">{domainLabel(principle.domain)}</span>
      </div>

      <DiffSideBySide
        oldVersion={previous}
        newVersion={{
          principle_text: principle.principle_text,
          domain: principle.domain,
          caveat_inline: principle.caveat_inline,
        }}
      />

      <div role="toolbar" className="flex justify-end gap-2 pt-2">
        <Button
          variant="outline"
          onClick={() => router.push("/knowledge/principles")}
        >
          {VI_LABELS.btn_cancel}
        </Button>

        <Dialog open={openChanges} onOpenChange={setOpenChanges}>
          <DialogTrigger asChild>
            <Button variant="outline" disabled={!canApprove || acting || isLoading}>
              {VI_LABELS.btn_request_changes}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{VI_LABELS.btn_request_changes}</DialogTitle>
              <DialogDescription>
                {VI_LABELS.request_changes_label}
              </DialogDescription>
            </DialogHeader>
            <Label htmlFor="changes-comment">
              {VI_LABELS.request_changes_label}
            </Label>
            <Textarea
              id="changes-comment"
              value={changesComment}
              onChange={(e) => setChangesComment(e.target.value)}
              placeholder={VI_LABELS.request_changes_placeholder}
              required
              rows={4}
            />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setOpenChanges(false)}
              >
                {VI_LABELS.btn_cancel}
              </Button>
              <Button
                onClick={handleRequestChanges}
                disabled={!changesComment.trim() || acting}
              >
                {VI_LABELS.btn_confirm}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={openReject} onOpenChange={setOpenReject}>
          <DialogTrigger asChild>
            <Button
              variant="destructive"
              disabled={!canApprove || acting || isLoading}
            >
              {VI_LABELS.btn_reject}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{VI_LABELS.btn_reject}</DialogTitle>
              <DialogDescription>
                {VI_LABELS.reject_reason_label}
              </DialogDescription>
            </DialogHeader>
            <Label htmlFor="reject-reason">{VI_LABELS.reject_reason_label}</Label>
            <Textarea
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={VI_LABELS.reject_reason_placeholder}
              required
              rows={4}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpenReject(false)}>
                {VI_LABELS.btn_cancel}
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectReason.trim() || acting}
              >
                {VI_LABELS.btn_confirm}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          onClick={handleApprove}
          disabled={!canApprove || acting || isLoading}
          aria-label={VI_LABELS.btn_approve}
          data-testid="approve-btn"
        >
          {VI_LABELS.btn_approve}
        </Button>
      </div>
    </div>
  );
}
