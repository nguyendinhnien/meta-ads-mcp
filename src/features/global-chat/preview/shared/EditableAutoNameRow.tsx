"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, PencilIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";
import { humanizeFieldPath } from "./field-labels";

interface Props {
  path: FieldPath;
  spec: EditableFieldSpec;
  // Resolved display value (snake_case helper handled outside).
  display: string;
  // User-entered override applied at Publish time (not yet rebuilt into the
  // preview spec). When non-null, the row renders a strikethrough diff
  // (original → override) and the row footer flips to a "pending" state so
  // the user remembers the rebuild + publish picks up this name.
  override: string | null;
  onCommit: (next: string | null) => void;
}

export function EditableAutoNameRow({ path, display, override, onCommit }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(override ?? display);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const effectiveValue = override ?? display;
  const canSubmit = draft.trim().length > 0 && draft.trim() !== effectiveValue.trim();
  const hasOverride = override !== null && override.trim() !== display.trim();

  // Auto-grow up to 120px then scroll inside the textarea — receipt context
  // around the row stays put even for very long names.
  useEffect(() => {
    if (!editing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [editing, draft]);

  const startEdit = () => {
    setDraft(override ?? display);
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(override ?? display);
  };

  const save = () => {
    if (!canSubmit) return;
    const next = draft.trim();
    onCommit(next === display.trim() ? null : next);
    setEditing(false);
  };

  const reset = () => {
    onCommit(null);
    setEditing(false);
    setDraft(display);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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
          className="block w-full resize-none overflow-y-auto rounded border bg-background px-2 py-1 font-mono text-[11px] leading-snug text-foreground outline-none focus-visible:ring-1 focus-visible:ring-primary"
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
      <div className="flex items-start gap-1">
        <span className="min-w-0 flex-1 break-all font-mono text-[11px] leading-snug">
          {hasOverride ? (
            <span className="font-medium text-foreground">{override}</span>
          ) : (
            <span className="text-muted-foreground">{display}</span>
          )}
        </span>
        {hasOverride ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={reset}
            className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
            aria-label="Reset campaign name to auto-generated"
            title="Bỏ override, dùng lại tên auto-gen"
          >
            <RotateCcwIcon className="h-3 w-3" />
          </Button>
        ) : null}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={startEdit}
          className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label="Edit campaign name"
          title={hasOverride ? "Sửa tên override" : "Đổi tên campaign — áp dụng khi Publish"}
        >
          <PencilIcon className="h-3 w-3" />
        </Button>
      </div>
      {hasOverride ? (
        <p
          className="text-[10px] italic text-muted-foreground/70"
          title={`Was: ${display}`}
        >
          Override sẽ áp dụng khi <strong className="not-italic">Publish</strong> · Was{" "}
          <span className="font-mono not-italic text-muted-foreground/60 line-through">
            {display}
          </span>
        </p>
      ) : null}
    </div>
  );
}
