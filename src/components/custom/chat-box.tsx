import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserIcon, BotIcon } from "lucide-react";

interface ChatMessage {
  role: "user" | "system";
  content: string;
}

interface ChatBoxProps {
  messages: ChatMessage[];
  className?: string;
}

export function ChatBox({ messages, className }: ChatBoxProps) {
  return (
    <div className={cn("flex flex-col gap-4 w-full", className)}>
      {messages.map((message, index) => (
        <div
          key={index}
          className={cn(
            "flex gap-3 items-start",
            message.role === "user" ? "justify-end" : "justify-start",
          )}
        >
          {message.role === "system" && (
            <Avatar className="h-8 w-8 border">
              <AvatarFallback className="bg-primary/10">
                <BotIcon className="h-4 w-4 text-primary" />
              </AvatarFallback>
            </Avatar>
          )}

          <div
            className={cn(
              "rounded-lg px-4 py-2 max-w-[80%] shadow-sm",
              message.role === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-muted",
            )}
          >
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          </div>

          {message.role === "user" && (
            <Avatar className="h-8 w-8 border">
              <AvatarFallback className="bg-blue-100 dark:bg-blue-900">
                <UserIcon className="h-4 w-4 text-blue-600 dark:text-blue-300" />
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      ))}
    </div>
  );
}
