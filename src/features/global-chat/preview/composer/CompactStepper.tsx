"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CheckIcon, ArrowLeftIcon, ArrowRightIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CompactStepConfig {
  id: string;
  title: string;
  body: ReactNode;
  // Returning false (or { isValid: false }) blocks Next; the optional errors
  // array surfaces under the dot rail.
  validate?: () => boolean | { isValid: boolean; errors?: string[] };
}

interface Props {
  steps: CompactStepConfig[];
  // Final-step button label + handler — replaces the "Next" button on the
  // last step. Disabled while submitting; spinner shown via `submitting`.
  submitLabel?: string;
  submitting?: boolean;
  onSubmit?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

export function CompactStepper({
  steps,
  submitLabel = "Submit",
  submitting = false,
  onSubmit,
  onCancel,
  cancelLabel = "Cancel",
}: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<string[]>([]);

  const current = steps[currentIndex];
  const isLast = currentIndex === steps.length - 1;

  const canJumpTo = useMemo(
    () => (idx: number) => idx <= currentIndex || completed.has(steps[idx].id),
    [currentIndex, completed, steps],
  );

  function runValidation(step: CompactStepConfig): { ok: boolean; errors: string[] } {
    if (!step.validate) return { ok: true, errors: [] };
    const result = step.validate();
    if (typeof result === "boolean") return { ok: result, errors: [] };
    return { ok: result.isValid, errors: result.errors ?? [] };
  }

  function goNext() {
    const v = runValidation(current);
    if (!v.ok) {
      setErrors(v.errors);
      return;
    }
    setErrors([]);
    setCompleted((prev) => new Set([...prev, current.id]));
    if (isLast) {
      onSubmit?.();
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function goPrev() {
    if (currentIndex === 0) return;
    setErrors([]);
    setCurrentIndex(currentIndex - 1);
  }

  function jumpTo(idx: number) {
    if (!canJumpTo(idx) || idx === currentIndex) return;
    setErrors([]);
    setCurrentIndex(idx);
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {/* Dot rail */}
      <div className="flex items-center gap-1">
        {steps.map((step, idx) => {
          const isDone = completed.has(step.id);
          const isCurrent = idx === currentIndex;
          const clickable = canJumpTo(idx);
          return (
            <div key={step.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => jumpTo(idx)}
                disabled={!clickable}
                aria-label={`Step ${idx + 1}: ${step.title}`}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-medium transition-colors",
                  isCurrent && "bg-primary text-primary-foreground",
                  !isCurrent && isDone && "bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/30",
                  !isCurrent && !isDone && "bg-muted text-muted-foreground",
                  !clickable && "cursor-not-allowed opacity-60",
                )}
              >
                {isDone && !isCurrent ? <CheckIcon className="h-3 w-3" /> : idx + 1}
              </button>
              {idx < steps.length - 1 ? (
                <div
                  className={cn(
                    "h-px w-3",
                    completed.has(step.id) ? "bg-emerald-500/40" : "bg-border",
                  )}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Title */}
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Bước {currentIndex + 1} / {steps.length} · {current.title}
      </div>

      {/* Validation errors */}
      {errors.length > 0 ? (
        <div className="rounded border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Body */}
      <div>{current.body}</div>

      {/* Footer */}
      <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={submitting}
        >
          {cancelLabel}
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goPrev}
            disabled={currentIndex === 0 || submitting}
          >
            <ArrowLeftIcon className="mr-1 h-3 w-3" />
            Trước
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={goNext}
            disabled={submitting}
          >
            {submitting && isLast ? <Loader2Icon className="mr-1 h-3 w-3 animate-spin" /> : null}
            {isLast ? submitLabel : "Tiếp"}
            {!isLast ? <ArrowRightIcon className="ml-1 h-3 w-3" /> : null}
          </Button>
        </div>
      </div>
    </div>
  );
}
