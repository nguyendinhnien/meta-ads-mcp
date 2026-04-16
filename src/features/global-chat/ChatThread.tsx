"use client";
import { useState, useRef, useEffect } from "react";
import { SendHorizonalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import AgentChatMessages from "@/features/agent-chat/AgentChatMessages";
import type { ChatMessage } from "@/features/agent-chat/agent-chat-types";
import type { PreviewPayload } from "./ChatLayout";

interface ChatThreadProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onSend: (text: string) => void;
  onPreview: (payload: PreviewPayload) => void;
}

export function ChatThread({ messages, isStreaming, onSend }: ChatThreadProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    onSend(text);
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
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <AgentChatMessages messages={messages} />
        <div ref={bottomRef} />
      </div>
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
            disabled={!input.trim() || isStreaming}
            className="shrink-0 h-10 w-10"
          >
            <SendHorizonalIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
