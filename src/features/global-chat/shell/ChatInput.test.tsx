import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChatInput } from "./ChatInput";

describe("ChatInput", () => {
  const baseProps = {
    isStreaming: false,
    onSend: vi.fn(),
    onStop: vi.fn(),
    onNewChat: vi.fn(),
    onClearSession: vi.fn(),
    onOpenHelp: vi.fn(),
    onOpenAgents: vi.fn(),
    onOpenContext: vi.fn(),
    onOpenSchedule: vi.fn(),
    lastUserMessage: "",
  };

  it("sends on Enter", () => {
    const onSend = vi.fn();
    render(<ChatInput {...baseProps} onSend={onSend} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "hello" } });
    fireEvent.keyDown(ta, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("hello");
  });

  it("newlines on Shift+Enter (does not send)", () => {
    const onSend = vi.fn();
    render(<ChatInput {...baseProps} onSend={onSend} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "hello" } });
    fireEvent.keyDown(ta, { key: "Enter", shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("swaps Send → Stop button when streaming", () => {
    render(<ChatInput {...baseProps} isStreaming={true} />);
    expect(screen.queryByRole("button", { name: /send/i })).toBeNull();
    expect(screen.getByRole("button", { name: /stop/i })).toBeInTheDocument();
  });

  it("fires onStop on Stop click", () => {
    const onStop = vi.fn();
    render(<ChatInput {...baseProps} isStreaming={true} onStop={onStop} />);
    fireEvent.click(screen.getByRole("button", { name: /stop/i }));
    expect(onStop).toHaveBeenCalledOnce();
  });

  it("opens slash menu when typing / at position 0", () => {
    render(<ChatInput {...baseProps} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "/n" } });
    expect(screen.getByText("/new")).toBeInTheDocument();
  });

  it("expands slash command on click — /new calls onNewChat", () => {
    const onNewChat = vi.fn();
    render(<ChatInput {...baseProps} onNewChat={onNewChat} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "/n" } });
    fireEvent.click(screen.getByText("/new"));
    expect(onNewChat).toHaveBeenCalledOnce();
  });

  it("prefills with lastUserMessage on ↑ when input empty", () => {
    render(<ChatInput {...baseProps} lastUserMessage="previous msg" />);
    const ta = screen.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.keyDown(ta, { key: "ArrowUp" });
    expect(ta.value).toBe("previous msg");
  });
});
