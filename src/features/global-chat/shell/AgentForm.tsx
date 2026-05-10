"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { AGENT_CRUD_DISABLED_TOOLTIP, AGENT_CRUD_ENABLED } from "../lib/agent-crud-capability";
import type { AgentMutationInput } from "../lib/agent-mutations";
import type { AgentCategory, AgentDescriptor } from "@/lib/types/agent-objects";

const CATEGORY_OPTIONS: AgentCategory[] = [
  "Daily Operations",
  "Budget",
  "Creative",
  "General",
];

interface Props {
  /** When provided, the form starts with these values (edit mode). */
  initial?: AgentDescriptor | null;
  submitLabel: string;
  onSubmit: (input: AgentMutationInput) => Promise<void>;
  onCancel: () => void;
}

/**
 * Shared form for Create + Edit agent flows. Keeps shape close to the
 * BE expectation in `agent-mutations.ts`. Save button is disabled when
 * AGENT_CRUD_ENABLED is false (BE endpoints pending) — the rest of
 * the form stays interactive so the operator can still inspect /
 * compose drafts even before BE ships.
 */
export function AgentForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [purpose, setPurpose] = useState(initial?.purpose ?? "");
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? "");
  const [category, setCategory] = useState<AgentCategory>(initial?.category ?? "General");
  const [boundary, setBoundary] = useState(initial?.boundary ?? "");
  const [primaryCta, setPrimaryCta] = useState(initial?.primaryCta ?? "");
  const [goodForText, setGoodForText] = useState((initial?.goodFor ?? []).join("\n"));
  const [schedulable, setSchedulable] = useState<boolean>(initial?.schedulable ?? false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = displayName.trim().length > 0 && purpose.trim().length > 0;
  const isLockedByCapability = !AGENT_CRUD_ENABLED;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isValid || submitting || isLockedByCapability) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        displayName: displayName.trim(),
        purpose: purpose.trim(),
        systemPrompt: systemPrompt.trim() || undefined,
        category,
        boundary: boundary.trim() || undefined,
        primaryCta: primaryCta.trim() || undefined,
        goodFor: goodForText
          .split("\n")
          .map((s) => s.trim())
          .filter((s) => s.length > 0),
        schedulable,
      });
    } catch (err) {
      setError((err as Error).message ?? "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="agent-name">Tên agent</Label>
        <Input
          id="agent-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="VD: Daily UA Manager"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="agent-purpose">Mô tả ngắn</Label>
        <Textarea
          id="agent-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="Mô tả mục đích agent — operator đọc để hiểu khi nào dùng."
          rows={2}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="agent-system-prompt">System prompt</Label>
        <Textarea
          id="agent-system-prompt"
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="Multi-paragraph instructions BE feeds Claude. Để trống nếu agent dùng prompt_builder mặc định."
          rows={6}
          className="font-mono text-xs leading-relaxed"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="agent-category">Category</Label>
          <select
            id="agent-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as AgentCategory)}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col justify-end gap-1.5">
          <div className="flex items-center gap-2">
            <Switch checked={schedulable} onCheckedChange={setSchedulable} />
            <Label>Schedulable</Label>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="agent-good-for">Good for (mỗi dòng 1 ý)</Label>
        <Textarea
          id="agent-good-for"
          value={goodForText}
          onChange={(e) => setGoodForText(e.target.value)}
          placeholder={"Daily morning brief\nMulti-account snapshot"}
          rows={3}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="agent-boundary">Giới hạn</Label>
        <Input
          id="agent-boundary"
          value={boundary}
          onChange={(e) => setBoundary(e.target.value)}
          placeholder="VD: Preview-only; execute chỉ sau xác nhận."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="agent-primary-cta">Câu hỏi mẫu</Label>
        <Input
          id="agent-primary-cta"
          value={primaryCta}
          onChange={(e) => setPrimaryCta(e.target.value)}
          placeholder="VD: Tạo brief UA hôm nay"
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </Button>
        <Button
          type="submit"
          disabled={!isValid || submitting || isLockedByCapability}
          title={isLockedByCapability ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
        >
          {submitting ? "Đang lưu…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
