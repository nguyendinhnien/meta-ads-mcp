"use client";

import { useEffect, useState } from "react";
import type { AssetConfig } from "@/lib/types";
import type {
  ClarificationRequest,
  ClarificationResponseValue,
  ClarificationSubQuestion,
} from "../../../global-chat-contract";
import { AssetPickerField } from "../AssetPickerField";
import { summaryLabel } from "./clarification-value";

interface BodyProps {
  request: ClarificationRequest | ClarificationSubQuestion;
  onChange: (value: ClarificationResponseValue | null, label: string) => void;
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
    onChange(value, summaryLabel(value));
  }, [assets, onChange]);

  return <AssetPickerField value={assets} onChange={setAssets} />;
}
