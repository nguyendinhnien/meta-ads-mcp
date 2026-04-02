export type GuideLang = "en" | "vi";

export type GuideItem = {
  id: string;
  title: string;
  titleVi: string;
  icon: "MessageSquareMoreIcon" | "FolderTreeIcon";
  category: string;
  categoryVi: string;
  path: string;
};

export const GUIDE_ITEMS: GuideItem[] = [
  {
    id: "agent-widget",
    title: "Agent Chat Widget",
    titleVi: "Widget Chat Agent",
    icon: "MessageSquareMoreIcon",
    category: "AI Assistant",
    categoryVi: "Trợ lý AI",
    path: "/dashboard/guides/agent-widget.html",
  },
  {
    id: "claude-files",
    title: "Claude Files",
    titleVi: "Claude Files",
    icon: "FolderTreeIcon",
    category: "File Management",
    categoryVi: "Quản lý tệp",
    path: "/dashboard/guides/claude-files.html",
  },
];

export function getGuideTitle(item: GuideItem, lang: GuideLang): string {
  return lang === "vi" ? item.titleVi : item.title;
}

export function getGuideCategory(item: GuideItem, lang: GuideLang): string {
  return lang === "vi" ? item.categoryVi : item.category;
}

export function getGuidePath(item: GuideItem, lang: GuideLang): string {
  if (lang === "vi") {
    return item.path.replace(".html", ".vi.html");
  }
  return item.path;
}
