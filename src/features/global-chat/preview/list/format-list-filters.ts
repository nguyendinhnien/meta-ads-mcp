import type { CampaignManagePreviewPayload } from "../../global-chat-contract";

export function describeListFilters(bundle: CampaignManagePreviewPayload): string {
  const f = bundle.list_filters_applied;
  if (!f) return "All campaigns";
  const parts: string[] = [];
  if (f.status && f.status !== "all") parts.push(f.status);
  if (f.search) parts.push(`"${f.search}"`);
  if (f.date_from && f.date_to) parts.push(`${f.date_from} → ${f.date_to}`);
  return parts.length > 0 ? parts.join(" · ") : "All campaigns";
}
