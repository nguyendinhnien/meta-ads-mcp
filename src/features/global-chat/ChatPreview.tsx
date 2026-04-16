"use client";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PreviewPayload } from "./ChatLayout";

interface ChatPreviewProps {
  content: PreviewPayload | null;
  onClose: () => void;
}

export function ChatPreview({ content, onClose }: ChatPreviewProps) {
  const isHtml = content?.type === "html" && typeof content?.data === "string";

  return (
    <div className="flex flex-col h-full border-l border-primary/30">
      {/* Preview header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b shrink-0">
        <span className="text-xs font-semibold text-primary uppercase tracking-wide">Preview</span>
        <div className="flex items-center gap-2">
          {isHtml && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                try {
                  const html = content?.data as string;
                  const blob = new Blob([html], { type: "text/html" });
                  const url = URL.createObjectURL(blob);
                  window.open(url, "_blank", "noopener");
                  setTimeout(() => URL.revokeObjectURL(url), 10000);
                } catch {
                  // ignore
                }
              }}
            >
              Open
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
            <XIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Preview body */}
      <div className="flex-1 overflow-hidden p-4">
        {!content ? (
          <p className="text-muted-foreground text-sm">No preview content.</p>
        ) : isHtml ? (
          <div className="flex flex-col h-full">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: html</div>
            <div className="mt-3 flex-1 overflow-hidden border rounded">
              <iframe
                title="chat-html-preview"
                srcDoc={content.data as string}
                sandbox=""
                className="w-full h-full hide-scrollbar"
                style={{ border: "none", overflow: "hidden" }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 overflow-auto h-full hide-scrollbar">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: {content.type}</div>
            <pre className="bg-muted rounded-md p-3 text-xs overflow-auto whitespace-pre-wrap break-all hide-scrollbar">
              {JSON.stringify(content.data, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
