"use client";

import { useEffect, useState } from "react";
import type { AssetConfig } from "@/lib/types";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { useKeys } from "@/providers/keys-provider";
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
  const { selectedWorkspaceCode, selectedAdAccountId } = useV2Scope();
  const { keys } = useKeys();
  // Chat-inline picker has no composer state to drive scope, so fall back to
  // the active V2 scope (else legacy keys workspace) for the AssetBrowser.
  const workspaceCode = selectedWorkspaceCode || keys?.workspace?.workspaceCode || undefined;
  const adAccountId = selectedAdAccountId || keys?.workspace?.manageAdAccounts?.[0]?.id || undefined;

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

  return (
    <AssetPickerField
      value={assets}
      onChange={setAssets}
      workspaceCode={workspaceCode}
      adAccountId={adAccountId}
    />
  );
}
