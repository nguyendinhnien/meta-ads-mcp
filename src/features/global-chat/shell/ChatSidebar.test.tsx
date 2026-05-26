import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ChatSidebar } from "./ChatSidebar";

let pathnameMock = "/v2/smart-dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock,
}));

vi.mock("./ChatSidebarBranding", () => ({
  ChatSidebarBranding: () => <div>UA Companion</div>,
}));

vi.mock("@/components/nav-user", () => ({
  NavUser: () => <div>User</div>,
}));

vi.mock("@/features/dashboard/claude-files/components/claude-files-section", () => ({
  ClaudeFilesSection: () => <div>Files</div>,
}));

vi.mock("../lib/use-auto-session-flags", () => ({
  useAutoSessionFlags: () => ({
    autoSessionIds: new Set(),
    unreadAutoIds: new Set(),
    markRead: vi.fn(),
  }),
}));

describe("ChatSidebar", () => {
  beforeEach(() => {
    pathnameMock = "/v2/smart-dashboard";
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("separates workspace navigation from chat sessions", () => {
    render(
      <SidebarProvider>
        <ChatSidebar
          sessions={[{ id: "s1", title: "Launch plan", updatedAt: 1, isPinned: false }]}
          activeId="s1"
          onSelect={vi.fn()}
          onNew={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onRename={vi.fn()}
        />
      </SidebarProvider>,
    );

    expect(screen.getByText("Workspace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /smart dashboard/i })).toHaveAttribute(
      "href",
      "/v2/smart-dashboard",
    );
    expect(screen.queryByRole("link", { name: /^chat$/i })).not.toBeInTheDocument();
    expect(screen.getByText("Automation")).toBeInTheDocument();
    expect(screen.getByText("Data & Knowledge")).toBeInTheDocument();
    expect(screen.getAllByText("Preview")).toHaveLength(2);
    expect(screen.queryByText("Beta")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /agents/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /knowledge bases/i })).not.toBeInTheDocument();
    expect(screen.getByText("Chats")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /new chat/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /search chats/i })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Search chats...")).not.toBeInTheDocument();
    expect(screen.getByText("Launch plan")).toBeInTheDocument();
  });

  it("lets preview navigation groups collapse independently", () => {
    render(
      <SidebarProvider>
        <ChatSidebar
          sessions={[]}
          activeId=""
          onSelect={vi.fn()}
          onNew={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onRename={vi.fn()}
        />
      </SidebarProvider>,
    );

    expect(screen.queryByRole("link", { name: /agents/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /knowledge bases/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /automation preview/i }));
    expect(screen.getByRole("link", { name: /agents/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /schedules/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /knowledge bases/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /automation preview/i }));
    expect(screen.queryByRole("link", { name: /agents/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /schedules/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /data & knowledge preview/i }));
    expect(screen.getByRole("link", { name: /knowledge bases/i })).toBeInTheDocument();
    expect(screen.getByText("Skill Management")).toBeInTheDocument();
  });

  it("opens chat search in a modal and selects a chat", () => {
    const onSelect = vi.fn();
    render(
      <SidebarProvider>
        <ChatSidebar
          sessions={[
            { id: "s1", title: "Launch plan", updatedAt: 1, isPinned: false },
            { id: "s2", title: "Weekly review", updatedAt: 2, isPinned: true },
          ]}
          activeId=""
          onSelect={onSelect}
          onNew={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onRename={vi.fn()}
        />
      </SidebarProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /search chats/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByPlaceholderText("Search chats...")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByText("Weekly review"));
    expect(onSelect).toHaveBeenCalledWith("s2");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
