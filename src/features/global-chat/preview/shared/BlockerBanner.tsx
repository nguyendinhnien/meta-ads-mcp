import { AlertTriangleIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PREVIEW_TOKENS } from "./preview-tokens";

interface Props {
  reasons?: string[] | null;
}

// Surfaces BE-side blocked_reasons at the top of the receipt so users see why
// publish is gated without needing to expand the Risk & validation section
// first. Returns null when there are no reasons — never render an empty box.
export function BlockerBanner({ reasons }: Props) {
  const list = (reasons ?? []).filter((r) => r && r.trim().length > 0);
  if (list.length === 0) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded border px-3 py-2 text-xs",
        PREVIEW_TOKENS.blockerSurface,
        PREVIEW_TOKENS.blockerBorder,
        PREVIEW_TOKENS.blockerText,
      )}
    >
      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="font-semibold">
          {list.length === 1 ? "Cần xử lý trước khi Publish" : `Cần xử lý trước khi Publish (${list.length})`}
        </div>
        <ul className="ml-3 list-disc space-y-0.5">
          {list.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
