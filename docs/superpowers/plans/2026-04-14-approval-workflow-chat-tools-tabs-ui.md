# Tools / Chat Tab UI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a centered Tools/Chat tab switcher to the Approval Workflow page and a 3-panel UI shell for the Chat tab (history · chat · resizable preview) — UI only, no chat logic wired up.

**Architecture:** Wrap `home.tsx` in shadcn `<Tabs>`. Tools tab renders the existing page unchanged. Chat tab renders a new `ChatLayout` with a fixed 220px history sidebar, a flex chat area, and an optionally-visible resizable preview panel powered by shadcn `ResizablePanelGroup`.

**Tech Stack:** Next.js 14, React, Tailwind CSS, shadcn/ui (`Tabs`, `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle` — all already in codebase)

---

## File Map

| Action | File |
|---|---|
| Modify | `src/components/layout/pages/approval-workflow/home.tsx` |
| Create | `src/components/layout/pages/approval-workflow/chat/ChatLayout.tsx` |
| Create | `src/components/layout/pages/approval-workflow/chat/ChatHistory.tsx` |
| Create | `src/components/layout/pages/approval-workflow/chat/ChatThread.tsx` |
| Create | `src/components/layout/pages/approval-workflow/chat/ChatPreview.tsx` |

No new dependencies. No backend changes. No localStorage. No API calls.

---

## Task 1: Add Tools/Chat tab switcher to `home.tsx`

**Files:**
- Modify: `src/components/layout/pages/approval-workflow/home.tsx`

- [ ] **Replace the `MainComponent` return value** with a `<Tabs>` wrapper that puts a centered pill toggle in a top bar, Tools content below for the existing page, and a placeholder for Chat:

```tsx
"use client";
import { useEffect, useState, Suspense } from "react";
import { SkeletonLoading } from "./SkeletonLoading";
import { ListQueue } from "./list";
import { Header } from "./header";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const ApprovalWorkflowSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return null;

  const isLoading = false;

  return (
    <Tabs defaultValue="tools" className="flex flex-col h-screen">
      {/* ── Top bar with centered tab toggle ── */}
      <div className="relative flex items-center border-b h-10 shrink-0 px-3">
        <TabsList className="absolute left-1/2 -translate-x-1/2 h-7">
          <TabsTrigger value="tools" className="text-xs px-4">Tools</TabsTrigger>
          <TabsTrigger value="chat" className="text-xs px-4">Chat</TabsTrigger>
        </TabsList>
      </div>

      {/* ── Tools tab: existing page unchanged ── */}
      <TabsContent value="tools" className="flex-1 overflow-auto mt-0">
        {isLoading ? (
          <SkeletonLoading />
        ) : (
          <>
            <Header />
            <ListQueue />
          </>
        )}
      </TabsContent>

      {/* ── Chat tab: full-height layout shell ── */}
      <TabsContent value="chat" className="flex-1 overflow-hidden mt-0 p-0">
        <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
          Chat coming soon
        </div>
      </TabsContent>
    </Tabs>
  );
}
```

- [ ] **Verify in browser:** page loads, Tools tab shows the existing approval workflow, Chat tab shows "Chat coming soon" placeholder. Tab pill is centered in the top bar.

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/home.tsx
git commit -m "feat: add centered Tools/Chat tab switcher to approval workflow"
```

---

## Task 2: Create `ChatLayout.tsx` — 3-panel shell

**Files:**
- Create: `src/components/layout/pages/approval-workflow/chat/ChatLayout.tsx`

- [ ] **Create the file:**

```tsx
"use client";
import { useState } from "react";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ChatHistory } from "./ChatHistory";
import { ChatThread } from "./ChatThread";
import { ChatPreview } from "./ChatPreview";

export type PreviewPayload = {
  type: "campaign" | "queue" | "report" | "json";
  data: unknown;
};

export function ChatLayout() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewContent, setPreviewContent] = useState<PreviewPayload | null>(null);

  const handlePreview = (payload: PreviewPayload) => {
    setPreviewContent(payload);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setPreviewContent(null);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* History — fixed width, not resizable */}
      <div className="w-[220px] shrink-0 border-r flex flex-col">
        <ChatHistory />
      </div>

      {/* Chat + optional resizable Preview */}
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={100} minSize={40}>
          <ChatThread onPreview={handlePreview} />
        </ResizablePanel>

        {previewOpen && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={15} maxSize={50}>
              <ChatPreview content={previewContent} onClose={handleClosePreview} />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
    </div>
  );
}
```

- [ ] **Wire into `home.tsx`** — replace the "Chat coming soon" placeholder:

```tsx
// Add import at top of home.tsx:
import { ChatLayout } from "./chat/ChatLayout";

// Replace the Chat TabsContent body:
<TabsContent value="chat" className="flex-1 overflow-hidden mt-0 p-0">
  <ChatLayout />
</TabsContent>
```

- [ ] **Verify in browser:** switching to Chat tab shows the 3-panel area (history sidebar + main area). No errors in console.

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/chat/ChatLayout.tsx \
        src/components/layout/pages/approval-workflow/home.tsx
git commit -m "feat: add ChatLayout 3-panel shell to approval workflow chat tab"
```

---

## Task 3: Create `ChatHistory.tsx` — left history panel

**Files:**
- Create: `src/components/layout/pages/approval-workflow/chat/ChatHistory.tsx`

- [ ] **Create the file:**

```tsx
"use client";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Placeholder conversation type — replace with real type when logic is wired
export type ConversationStub = {
  id: string;
  title: string;
  createdAt: string;
};

// Static stubs so the UI is visible during development
const STUB_CONVERSATIONS: ConversationStub[] = [
  { id: "1", title: "Campaign budget review", createdAt: "2026-04-14" },
  { id: "2", title: "Queue approval summary", createdAt: "2026-04-13" },
  { id: "3", title: "Game performance check", createdAt: "2026-04-12" },
];

interface ChatHistoryProps {
  activeId?: string;
  onSelect?: (id: string) => void;
  onNew?: () => void;
}

export function ChatHistory({
  activeId,
  onSelect,
  onNew,
}: ChatHistoryProps) {
  return (
    <div className="flex flex-col h-full">
      {/* New chat button */}
      <div className="p-3 border-b shrink-0">
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={onNew}
        >
          <PlusIcon className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto py-2">
        {STUB_CONVERSATIONS.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect?.(conv.id)}
            className={cn(
              "w-full text-left px-3 py-2 text-sm transition-colors truncate",
              "hover:bg-muted",
              activeId === conv.id
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-muted-foreground",
            )}
          >
            {conv.title}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Verify in browser:** left panel shows "New Chat" button and 3 stub conversations. Active item has primary background.

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/chat/ChatHistory.tsx
git commit -m "feat: add ChatHistory panel UI with stub conversations"
```

---

## Task 4: Create `ChatThread.tsx` — center chat panel

**Files:**
- Create: `src/components/layout/pages/approval-workflow/chat/ChatThread.tsx`

- [ ] **Create the file:**

```tsx
"use client";
import { useState, useRef, useEffect } from "react";
import { SendHorizonalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { PreviewPayload } from "./ChatLayout";

// Placeholder message type — replace with real type when logic is wired
type MessageStub = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

// Static stubs so the UI thread is visible during development
const STUB_MESSAGES: MessageStub[] = [
  { id: "1", role: "user", content: "Show me the pending campaigns for this week." },
  {
    id: "2",
    role: "assistant",
    content:
      "Here are the 3 campaigns currently pending approval. Campaign A has a budget of $500, Campaign B is paused and waiting review, and Campaign C was submitted 2 hours ago.",
  },
  { id: "3", role: "user", content: "Which one has the highest spend?" },
];

interface ChatThreadProps {
  onPreview?: (payload: PreviewPayload) => void;
}

export function ChatThread({ onPreview }: ChatThreadProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleSend = () => {
    if (!input.trim()) return;
    // TODO: wire to real chat logic
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Message thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {STUB_MESSAGES.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex",
              msg.role === "user" ? "justify-end" : "justify-start",
            )}
          >
            <div
              className={cn(
                "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-muted text-foreground rounded-bl-sm",
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Demo button to test preview panel sliding in */}
        <div className="flex justify-start">
          <button
            className="text-xs text-primary underline underline-offset-2"
            onClick={() =>
              onPreview?.({ type: "queue", data: { id: "demo-123", status: "pending" } })
            }
          >
            [dev] Open preview panel →
          </button>
        </div>

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t p-3 shrink-0">
        <div className="flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about campaigns, queues, performance…"
            className="min-h-[40px] max-h-[120px] resize-none text-sm"
            rows={1}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!input.trim()}
            className="shrink-0 h-10 w-10"
          >
            <SendHorizonalIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Verify in browser:** center panel shows stub messages with user bubbles on right, assistant bubbles on left. Input bar at bottom. "[dev] Open preview panel →" link is visible.

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/chat/ChatThread.tsx
git commit -m "feat: add ChatThread panel UI with stub messages and input bar"
```

---

## Task 5: Create `ChatPreview.tsx` — right preview panel

**Files:**
- Create: `src/components/layout/pages/approval-workflow/chat/ChatPreview.tsx`

- [ ] **Create the file:**

```tsx
"use client";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PreviewPayload } from "./ChatLayout";

interface ChatPreviewProps {
  content: PreviewPayload | null;
  onClose: () => void;
}

export function ChatPreview({ content, onClose }: ChatPreviewProps) {
  return (
    <div className="flex flex-col h-full border-l border-primary/30">
      {/* Preview header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b shrink-0">
        <span className="text-xs font-semibold text-primary uppercase tracking-wide">
          Preview
        </span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <XIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Preview body */}
      <div className="flex-1 overflow-y-auto p-4">
        {!content ? (
          <p className="text-muted-foreground text-sm">No preview content.</p>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">
              Type: {content.type}
            </div>
            <pre className="bg-muted rounded-md p-3 text-xs overflow-auto whitespace-pre-wrap break-all">
              {JSON.stringify(content.data, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Verify in browser:**
  1. Click "[dev] Open preview panel →" in the chat thread
  2. Preview panel slides in from the right with a drag handle
  3. Panel is resizable by dragging the handle
  4. "✕" button closes the panel and it disappears

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/chat/ChatPreview.tsx
git commit -m "feat: add ChatPreview panel UI with close button and JSON display"
```

---

## Task 6: Wire `ChatHistory` props into `ChatLayout`

**Files:**
- Modify: `src/components/layout/pages/approval-workflow/chat/ChatLayout.tsx`

- [ ] **Add `activeConversationId` state and pass props to `ChatHistory`:**

```tsx
"use client";
import { useState } from "react";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ChatHistory } from "./ChatHistory";
import { ChatThread } from "./ChatThread";
import { ChatPreview } from "./ChatPreview";

export type PreviewPayload = {
  type: "campaign" | "queue" | "report" | "json";
  data: unknown;
};

export function ChatLayout() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewContent, setPreviewContent] = useState<PreviewPayload | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>("1");

  const handlePreview = (payload: PreviewPayload) => {
    setPreviewContent(payload);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setPreviewContent(null);
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setPreviewOpen(false);
    setPreviewContent(null);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* History — fixed width, not resizable */}
      <div className="w-[220px] shrink-0 border-r flex flex-col">
        <ChatHistory
          activeId={activeConversationId ?? undefined}
          onSelect={setActiveConversationId}
          onNew={handleNewChat}
        />
      </div>

      {/* Chat + optional resizable Preview */}
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={100} minSize={40}>
          <ChatThread onPreview={handlePreview} />
        </ResizablePanel>

        {previewOpen && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={15} maxSize={50}>
              <ChatPreview content={previewContent} onClose={handleClosePreview} />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
    </div>
  );
}
```

- [ ] **Verify in browser:**
  - "New Chat" button clears the active selection and closes the preview panel
  - Clicking a conversation in history highlights it in primary color

- [ ] **Commit:**
```bash
git add src/components/layout/pages/approval-workflow/chat/ChatLayout.tsx
git commit -m "feat: wire ChatHistory selection and new-chat into ChatLayout"
```
