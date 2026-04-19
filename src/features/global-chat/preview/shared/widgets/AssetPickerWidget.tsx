"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { AssetConfig } from "@/lib/types";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
} from "../../../global-chat-contract";
import { AssetPickerField } from "../AssetPickerField";
import { summaryLabel } from "./clarification-value";

interface Props {
  request: ClarificationRequest;
  onConfirm: (label: string, value: ClarificationResponseValue) => void;
}

export function AssetPickerWidget({ request, onConfirm }: Props) {
  const [assets, setAssets] = useState<AssetConfig[]>([]);

  useEffect(() => {
    setAssets([]);
  }, [request.request_id]);

  const ready = assets.length > 0;

  const handleConfirm = () => {
    if (!ready) return;
    const value: ClarificationResponseValue = {
      kind: "asset_picker",
      asset_codes: assets.map((a) => a.assetCode),
    };
    onConfirm(summaryLabel(value), value);
  };

  return (
    <div className="space-y-3">
      <AssetPickerField value={assets} onChange={setAssets} />
      <div className="flex justify-end">
        <Button disabled={!ready} onClick={handleConfirm} className="min-w-[120px]">
          Xác nhận
        </Button>
      </div>
    </div>
  );
}
