"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { useKeys } from "@/providers/keys-provider";
import type { Principle, PrincipleHistory } from "@/lib/types/principle";
import { PrincipleEditor } from "./PrincipleEditor";
import { SkeletonLoading } from "./SkeletonLoading";
import { VI_LABELS } from "./strings";

export function PrincipleEditorPage({
  mode,
  id,
}: {
  mode: "new" | "edit";
  id?: string;
}) {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const { getPrinciple, getPrincipleHistory } = useApiPrinciple();

  const [initial, setInitial] = useState<Principle | undefined>(undefined);
  const [history, setHistory] = useState<PrincipleHistory | null>(null);
  const [loading, setLoading] = useState(mode === "edit");

  useEffect(() => {
    if (mode === "new" || !id) return;
    let cancelled = false;
    (async () => {
      // Fetch principle + history in parallel — same shape as the review page
      // so the editor's "Xem lịch sử" button has versions to render.
      const [pRes, hRes] = await Promise.all([
        getPrinciple(id),
        getPrincipleHistory(id),
      ]);
      if (cancelled) return;
      if ("error" in pRes && pRes.error) {
        toast.error(pRes.error || VI_LABELS.toast_error_generic);
        setLoading(false);
        return;
      }
      setInitial(pRes.principle);
      if (!("error" in hRes) || !hRes.error) {
        if (hRes.history) setHistory(hRes.history);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, id]);

  if (!userInfo?.permission || userInfo.permission.admin !== 1) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">403</h1>
        </div>
      </div>
    );
  }

  if (loading) return <SkeletonLoading />;

  return <PrincipleEditor mode={mode} initial={initial} history={history} />;
}
