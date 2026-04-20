"use client";

import { useEffect, useState } from "react";
import type { AssetConfig } from "@/lib/types";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { AssetPickerField } from "../AssetPickerField";

interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
}

// Label format: "Tôi chọn: Alpha (asset_a), Beta (asset_b)".
// Agent parses asset_code from the `(...)` tokens; name stays for humans.
function buildLabel(assets: AssetConfig[]): string {
  const parts = assets.map((a) => {
    const name = a.assetName?.trim();
    return name ? `${name} (${a.assetCode})` : `(${a.assetCode})`;
  });
  return `Tôi chọn: ${parts.join(", ")}`;
}

export function AssetPickerWidgetBody({ request, onChange }: BodyProps) {
  const [assets, setAssets] = useState<AssetConfig[]>([]);

  const requestIdKey =
    "request_id" in request ? request.request_id : request.question_id;

  useEffect(() => {
    setAssets([]);
  }, [requestIdKey]);

  useEffect(() => {
    if (assets.length === 0) {
      onChange(null, "");
      return;
    }
    const value: ClarificationResponseValue = {
      kind: "asset_picker",
      asset_codes: assets.map((a) => a.assetCode),
    };
    onChange(value, buildLabel(assets));
  }, [assets, onChange]);

  return <AssetPickerField value={assets} onChange={setAssets} />;
}
