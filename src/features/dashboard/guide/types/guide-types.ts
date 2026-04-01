export type GuideItem = {
  id: string;
  title: string;
  icon: "MessageSquareMoreIcon" | "FolderTreeIcon";
  category: string;
  path: string;
};

export const GUIDE_ITEMS: GuideItem[] = [
  {
    id: "agent-widget",
    title: "Agent Chat Widget",
    icon: "MessageSquareMoreIcon",
    category: "AI Assistant",
    path: "/dashboard/guides/agent-widget.html",
  },
  {
    id: "claude-files",
    title: "Claude Files",
    icon: "FolderTreeIcon",
    category: "File Management",
    path: "/dashboard/guides/claude-files.html",
  },
];
