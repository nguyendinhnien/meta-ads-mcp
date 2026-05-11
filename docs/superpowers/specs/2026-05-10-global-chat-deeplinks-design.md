# Global Chat — Legacy UI Deeplinks

**Date:** 2026-05-10
**Status:** Approved

## Problem

UA operator dùng global chat để list/edit/duplicate campaigns nhưng không có cách navigate nhanh sang legacy UI pages (campaign-manage, campaign-creator, adset-creator, ad-creator). Phải tự gõ URL hoặc dùng sidebar navigation riêng.

## Scope

Thêm deeplinks vào 2 surfaces trong global chat:

- **Surface A** — Preview pane (`CampaignListRow` dropdown): ExternalLink icon cạnh Edit và Duplicate mở legacy UI trong tab mới. Chat-action giữ nguyên.
- **Surface B** — Chat bubble: Agent embed markdown link trực tiếp vào text reply khi nhắc đến entity. `chat-markdown.tsx` đã render link với `target="_blank"` — không cần FE change thêm.

## Approach

**Approach A — Agent embed markdown link** (không cần BE change, không cần SSE event mới).

Agent tự embed link vào text response. FE không parse gì thêm. Tradeoff: agent phải biết URL params lúc generate — khả thi vì agent đã có `workspace_code`, `ad_account_id`, entity IDs từ tool results.

## URL Mapping

| Action | Path | Query params |
|---|---|---|
| list | `/fb/campaigns` | `workspaceCode`, `adAccountId`, `view=list` |
| edit campaign | `/fb/campaign-manage` | `workspaceCode`, `adAccountId`, `campaignCode=row.id`, `action=edit` |
| duplicate campaign | `/fb/campaign-manage` | `workspaceCode`, `adAccountId`, `campaignCode=row.id`, `action=copy` |
| campaign-creator | `/fb/campaign-creator` | `workspaceCode`, `adAccountId` |
| adset-creator | `/fb/adset-creator` | `workspaceCode`, `adAccountId`, `campaign_ids=row.id` |
| ad-creator | `/fb/ad-creator` | `workspaceCode`, `adAccountId` |

`campaignCode` dùng `row.id` (internal campaign ID). Assumption: `row.id` từ BE list endpoint = giá trị `campaignCode` mà `campaign-manage/home.tsx` gọi `getCampaign({ campaignCode })`. **Cần verify với BE trước khi implement** — nếu sai thì BE cần thêm `campaign_code` field vào `CampaignListRow`.

## Data Flow — Surface A (Preview pane)

```
ChatPreviewList
  bundle.list_filters_applied.workspace_code   ← từ SSE list_preview event
  bundle.list_filters_applied.ad_account_id    ← từ SSE list_preview event
  ↓ props
CampaignListRow
  workspaceCode?: string
  adAccountId?: string
  row.id → campaignCode
  → build URL → <a href={url} target="_blank"><ExternalLinkIcon /></a>
```

`list_filters_applied` được populated khi SSE `list_preview` event đến — trước khi rows render lần đầu, nên data luôn có sẵn lúc render.

**Fallback:** Nếu `workspaceCode` hoặc `adAccountId` undefined → ExternalLink icon không render. Row không bị break.

## Data Flow — Surface B (Chat bubble)

Agent embed vào text response:
```
Campaign [Zombie Defense VN](/fb/campaigns?workspaceCode=W1&adAccountId=A1&view=list)
đang ACTIVE, $50/ngày.
→ [Edit trên legacy UI](/fb/campaign-manage?workspaceCode=W1&adAccountId=A1&campaignCode=123&action=edit)
→ [Duplicate](/fb/campaign-manage?workspaceCode=W1&adAccountId=A1&campaignCode=123&action=copy)
```

`chat-markdown.tsx:56` đã có `target="_blank" rel="noopener noreferrer"` — link render đúng, không cần sửa.

## Files Changed

| File | Change |
|---|---|
| `src/features/global-chat/preview/list/legacy-urls.ts` | **Tạo mới** — URL builder util cho 6 action types |
| `src/features/global-chat/preview/list/CampaignListRow.tsx` | Nhận thêm `workspaceCode?` + `adAccountId?` props; thêm ExternalLink icon cạnh Edit và Duplicate trong dropdown |
| `src/features/global-chat/preview/ChatPreviewList.tsx` | Truyền `bundle.list_filters_applied?.workspace_code` + `ad_account_id` xuống mỗi `CampaignListRow` |
| `src/features/global-chat/chat-markdown.tsx` | Không sửa |

## Out of Scope (FE)

- Agent system prompt update — admin task qua `/admin/settings/prompts`, thêm URL pattern reference để agent biết format link embed vào chat bubble
- BE schema change — không cần (`CampaignListRow.id` đã là `campaignCode`)
- SSE event mới — không cần (Approach A dùng markdown link)

## Non-Goals

- Adset và Ad level deeplinks trong preview pane (chỉ có campaign list hiện tại)
- Deeplink cho GG (Google) campaigns — chỉ FB
- Inline entity detection/linkification trong chat bubble (agent tự viết link, FE không parse)
