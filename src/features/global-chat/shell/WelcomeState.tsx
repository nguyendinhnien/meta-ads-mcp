"use client";

import { Button } from "@/components/ui/button";
import { QUICK_ACTIONS } from "../lib/quick-actions";

interface Props {
  onPick: (template: string, cursorAt: string) => void;
  // Sibling to the prefill-based quick actions — opens the ComposerForm
  // in the preview pane for users who prefer the structured form path.
  onOpenComposer?: () => void;
}

export function WelcomeState({ onPick, onOpenComposer }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-8 gap-4 text-center">
      <div className="max-w-md space-y-2">
        <h2 className="text-lg font-semibold">Chào anh. Em là UA Agent.</h2>
        <p className="text-sm text-muted-foreground">
          Em có thể help anh tạo / edit / duplicate campaign, hoặc phân tích performance.
          Thử ngay với quick action dưới đây, hoặc gõ &quot;/&quot; để xem slash commands.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action.id}
            variant="outline"
            size="sm"
            onClick={() => onPick(action.template, action.cursorAt)}
            className="gap-2"
          >
            <span>{action.icon}</span>
            <span>
              {action.label}
              {action.betaBadge && " [beta]"}
            </span>
          </Button>
        ))}
        {onOpenComposer ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenComposer}
            className="gap-2"
          >
            <span aria-hidden>📋</span>
            <span>Campaign Composer</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
