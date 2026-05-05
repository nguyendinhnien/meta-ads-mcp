"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, PencilIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";
import { humanizeFieldPath } from "./field-labels";

interface Props {
  path: FieldPath;
  spec: EditableFieldSpec;
  // Resolved display value (snake_case helper handled outside).
  display: string;
  // When provided, Save click pushes a Vietnamese chat instruction instead
  // of mutating local state — agent picks it up and rebuilds the preview.
  onSendChatMessage?: (text: string) => void;
}

export function EditableAutoNameRow({ path, display, onSendChatMessage }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(display);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const canSubmit = draft.trim().length > 0 && draft.trim() !== display.trim();
  const disabled = !onSendChatMessage;

  // Auto-grow the textarea so the full campaign name is visible — these
  // strings often exceed 80 chars and the user explicitly asked to see the
  // entire value while editing instead of a horizontally-clipped input.
  useEffect(() => {
    if (!editing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [editing, draft]);

  const startEdit = () => {
    setDraft(display);
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(display);
  };

  const save = () => {
    if (!canSubmit || !onSendChatMessage) return;
    const newName = draft.trim();
    onSendChatMessage(`Đổi tên campaign từ "${display}" thành "${newName}" giúp em.`);
    setEditing(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Cmd/Ctrl + Enter saves; plain Enter inserts a newline (rare but matches
    // multi-line editor expectations). Escape cancels.
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  };

  if (editing) {
    return (
      <div className="space-y-1 rounded border border-primary/40 bg-card p-2" title={path}>
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {humanizeFieldPath(path)}
        </div>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          autoFocus
          rows={2}
          className="block w-full resize-none rounded border bg-background px-2 py-1 font-mono text-[11px] leading-snug text-foreground outline-none focus-visible:ring-1 focus-visible:ring-primary"
          aria-label="Edit campaign name"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] italic text-muted-foreground/70">
            ⌘↵ để Save · Esc để Cancel
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={cancel}
              className="h-7 px-2 text-xs"
            >
              <XIcon className="mr-1 h-3 w-3" />
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={save}
              disabled={!canSubmit}
              className="h-7 px-2 text-xs"
            >
              <CheckIcon className="mr-1 h-3 w-3" />
              Save
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0.5" title={path}>
      <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-2">
        <dt className="truncate text-muted-foreground">{humanizeFieldPath(path)}</dt>
        <dd className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
            {display}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={startEdit}
            disabled={disabled}
            className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
            aria-label="Edit campaign name"
            title={disabled ? "Edit unavailable in this view" : "Edit name via chat"}
          >
            <PencilIcon className="h-3 w-3" />
          </Button>
        </dd>
      </div>
      <p className="ml-[6.5rem] pl-2 text-[10px] italic text-muted-foreground/70">
        Tự động sinh — bấm <PencilIcon className="inline h-2.5 w-2.5 align-baseline" /> để đổi tên qua chat.
      </p>
    </div>
  );
}
