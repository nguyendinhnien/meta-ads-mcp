# Design: Tools / Chat Tab Layout — Approval Workflow Page

**Date:** 2026-04-14
**Status:** Approved

---

## Overview

Add a **Tools / Chat** two-tab switcher to the Approval Workflow page, centered in the top bar above all other content. Switching to Chat reveals a Claude-like 3-panel layout (history · chat · preview). The existing workflow table remains untouched under the Tools tab.

---

## Layout

### Top Bar — Tab Switcher

A centered segmented pill control sits in the topmost bar of the page, above the breadcrumb and all filters. Renders as two buttons inside a rounded container:

```
[sidebar trigger]     [ Tools  |  Chat ]     [...]
```

- Active tab: solid indigo background (`bg-primary`), white text
- Inactive tab: muted text (`text-muted-foreground`), no background
- Container: `bg-muted rounded-md p-0.5` (same pattern as shadcn `Tabs` list)
- Implemented with shadcn `<Tabs>` — `TabsList` centered via `absolute left-1/2 -translate-x-1/2` inside a `relative` header row

### Tools Tab (default)

Everything below the top bar is exactly the current page — breadcrumb row, filter bar, `<ListQueue>` table. No changes to existing components.

### Chat Tab

Below the top bar the page switches to a full-height 3-panel layout. The breadcrumb and filter bar are **not shown** in chat mode.

```
┌─────────────┬──────────────────────────┬─╌╌┬──────────────┐
│  History    │        Chat              │ ⋮  │   Preview    │
│  (fixed     │        (flex)            │drag│  (slides in  │
│   220px)    │                          │    │   when set)  │
└─────────────┴──────────────────────────┴────┴──────────────┘
```

---

## Panel Details

### History Panel (left, fixed width)

- **Width:** 220px, not resizable
- **Content:** List of past chat conversations, newest first
- **Active item:** highlighted with `bg-primary` row
- **New chat button:** at the top of the panel
- **State:** list is local-only for v1 (stored in `localStorage`), no backend

### Chat Panel (center, flex)

- **Width:** fills remaining space between history and preview (or full width minus history when preview is closed)
- **Content:** standard chat message thread — user bubbles right-aligned, AI bubbles left-aligned
- **Input bar:** fixed at bottom, multiline textarea + send button
- **Context:** each conversation is scoped to the current workspace + page (Approval Workflow). The AI has access to the current filter state as context (date range, game, status etc.)

### Preview Panel (right, resizable)

- **Default state:** hidden — panel does not exist in the DOM
- **Trigger:** appears when the AI response includes a previewable artifact (e.g. a campaign detail card, a report, a JSON payload, a queue action summary)
- **Animation:** slides in from the right (`transition-all duration-300`)
- **Width:** default 280px, resizable via drag handle (min 180px, max 50% of viewport)
- **Drag handle:** uses shadcn `<ResizablePanelGroup>` + `<ResizableHandle>` (already in codebase at `src/components/ui/resizable.tsx`)
- **Close:** ✕ button in preview header collapses the panel back to hidden
- **Border:** left border in `border-primary/50` to visually separate from chat

---

## Component Structure

```
approval-workflow/
  home.tsx                     ← add <Tabs> wrapper here
  header.tsx                   ← unchanged (only shown in Tools tab)
  list.tsx                     ← unchanged (only shown in Tools tab)
  chat/
    ChatLayout.tsx             ← NEW: ResizablePanelGroup wrapper
    ChatHistory.tsx            ← NEW: left history panel
    ChatThread.tsx             ← NEW: center message thread + input
    ChatPreview.tsx            ← NEW: right preview panel (conditional)
    chat-store.ts              ← NEW: localStorage persistence for conversations
```

### `home.tsx` changes

Wrap existing content in shadcn `<Tabs defaultValue="tools">`:

```tsx
<div className="relative flex items-center border-b px-3 h-10">
  {/* existing sidebar trigger left */}
  <TabsList className="absolute left-1/2 -translate-x-1/2">
    <TabsTrigger value="tools">Tools</TabsTrigger>
    <TabsTrigger value="chat">Chat</TabsTrigger>
  </TabsList>
</div>

<TabsContent value="tools">
  <Header />
  <ListQueue />
</TabsContent>

<TabsContent value="chat" className="h-[calc(100vh-41px)] p-0">
  <ChatLayout />
</TabsContent>
```

### `ChatLayout.tsx`

History panel is a **fixed-width div** (not resizable). Only the Chat↔Preview boundary is resizable.

```tsx
<div className="flex h-full">
  {/* History — fixed, not resizable */}
  <div className="w-[220px] shrink-0 border-r">
    <ChatHistory />
  </div>

  {/* Chat + optional resizable Preview */}
  <ResizablePanelGroup direction="horizontal" className="flex-1">
    <ResizablePanel defaultSize={100} minSize={40}>
      <ChatThread onPreview={(payload) => { setPreviewContent(payload); setPreviewOpen(true); }} />
    </ResizablePanel>
    {previewOpen && (
      <>
        <ResizableHandle />
        <ResizablePanel defaultSize={30} minSize={15} maxSize={50}>
          <ChatPreview content={previewContent} onClose={() => setPreviewOpen(false)} />
        </ResizablePanel>
      </>
    )}
  </ResizablePanelGroup>
</div>
```

---

## State Management

All chat state is component-local for v1:

| State | Location | Type |
|---|---|---|
| `activeTab` | `home.tsx` via shadcn Tabs | `"tools" \| "chat"` |
| `conversations` | `chat-store.ts` → localStorage | `Conversation[]` |
| `activeConversationId` | `ChatLayout.tsx` useState | `string \| null` |
| `messages` | `ChatThread.tsx` useState | `Message[]` |
| `previewOpen` | `ChatLayout.tsx` useState | `boolean` |
| `previewContent` | `ChatLayout.tsx` useState | `PreviewPayload \| null` |

### Types

```typescript
interface Conversation {
  id: string;
  title: string;           // auto-generated from first message
  createdAt: string;       // ISO date
  messages: Message[];
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  preview?: PreviewPayload; // if present, opens preview panel
  createdAt: string;
}

interface PreviewPayload {
  type: "campaign" | "queue" | "report" | "json";
  data: unknown;
}
```

localStorage key: `approval_chat_conversations_v1`

---

## Behavior Rules

1. **Tab memory:** active tab is NOT persisted — always opens on Tools tab on page load
2. **Preview lifecycle:** preview panel opens when a message with `preview` payload is received; closes with ✕ or when a new conversation starts
3. **History panel:** always visible when Chat tab is active; not collapsible in v1
4. **New conversation:** clicking "New Chat" in history panel creates a new `Conversation`, clears messages, closes preview
5. **Context passed to AI:** current filter state (dateRange, game, geo, status, action) is injected as system context so the AI can answer questions about the current view
6. **AI endpoint:** chat completions go through a new internal backend route (`/api/v1/chat/completion` on `NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API`) that proxies to the LLM — the Anthropic API is not called directly from the client. Conversations are stored in localStorage only (no server-side persistence in v1).

---

## Out of Scope (v1)

- Chat backend / server-side conversation persistence
- Sharing conversations
- History search
- Mobile layout (Chat tab is desktop-only for v1, hidden on small screens)
- Streaming AI responses (can be added in v2)
