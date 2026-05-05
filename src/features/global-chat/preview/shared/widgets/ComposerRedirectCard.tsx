"use client";

import { Button } from "@/components/ui/button";
import type { ComposerRedirect } from "../../../global-chat-contract";

interface Props {
  data: ComposerRedirect;
  // Receives the full redirect so callers can branch on mode (CREATE vs EDIT)
  // and read campaign_ref for the EDIT submit. CREATE callers can ignore the
  // mode field entirely.
  onOpen: (data: ComposerRedirect) => void;
}

// CTA card emitted when the agent decides a CREATE brief is too vague to
// resolve through 7 inline clarification widgets, OR when a bare
// `Edit campaign <id>` request needs the structured EDIT form. Sticky-above
// -input slot (rendered by ChatThread) so the user can either click
// "Mở Composer form" or keep typing — typing auto-dismisses the card via
// setComposerRedirect(null) in useGlobalChatMessages.sendMessage.
export function ComposerRedirectCard({ data, onOpen }: Props) {
  return (
    <div className="rounded-lg border border-primary/30 bg-background shadow-sm p-4 space-y-3">
      <div className="text-sm leading-relaxed whitespace-pre-line">
        {data.reason}
      </div>
      {data.intent_summary ? (
        <div className="text-xs italic text-muted-foreground">
          Em hiểu là: {data.intent_summary}
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button size="sm" onClick={() => onOpen(data)}>
          Mở Composer form
        </Button>
      </div>
    </div>
  );
}
