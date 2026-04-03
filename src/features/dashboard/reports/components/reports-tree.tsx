"use client";

import { useEffect, useState } from "react";

import {
  ChevronRightIcon,
  CodeIcon,
  DownloadIcon,
  FileIcon,
  FileTextIcon,
  FolderIcon,
  GlobeIcon,
  ImageIcon,
  Loader2Icon,
  SettingsIcon,
} from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import { cn } from "@/lib/utils";

import type { ReportFileEntry, ReportTreeNode } from "../utils/parse-report-tree";

type ReportsTreeProps = {
  root: ReportTreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  onDownloadFolder: (folderPath: string) => void;
  isDownloading?: boolean;
};

function ReportFileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === "text/html") return <GlobeIcon className="text-muted-foreground size-3 shrink-0" />;
  if (mimeType.startsWith("image/")) return <ImageIcon className="text-muted-foreground size-3 shrink-0" />;
  if (mimeType === "text/markdown") return <FileTextIcon className="text-muted-foreground size-3 shrink-0" />;
  if (mimeType === "text/x-python") return <CodeIcon className="text-muted-foreground size-3 shrink-0" />;
  if (mimeType === "text/yaml") return <SettingsIcon className="text-muted-foreground size-3 shrink-0" />;
  return <FileIcon className="text-muted-foreground size-3 shrink-0" />;
}

function nodeContainsPath(node: ReportTreeNode, path: string): boolean {
  if (node.files.some((f) => f.path === path)) return true;
  return node.children.some((child) => nodeContainsPath(child, path));
}

export function ReportsTree({ root, selectedPath, onSelect, onDownloadFolder, isDownloading }: ReportsTreeProps) {
  const getDefaultOpen = () => {
    if (selectedPath) {
      return root.children.filter((c) => nodeContainsPath(c, selectedPath)).map((c) => c.name);
    }
    return root.children.length > 0 ? [root.children[0].name] : [];
  };

  const [openFolders, setOpenFolders] = useState<Set<string>>(() => new Set(getDefaultOpen()));

  useEffect(() => {
    if (root.children.length === 0) return;
    setOpenFolders((prev) => {
      if (prev.size > 0) return prev;
      return new Set([root.children[0].name]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root.children.length]);

  useEffect(() => {
    if (!selectedPath) return;
    const segments = selectedPath.split("/");
    if (segments.length <= 1) return;

    setOpenFolders((prev) => {
      const next = new Set(prev);
      let path = "";
      for (let i = 0; i < segments.length - 1; i++) {
        path = path ? `${path}/${segments[i]}` : segments[i];
        next.add(path);
      }
      return next;
    });
  }, [selectedPath]);

  const toggleFolder = (key: string) => {
    setOpenFolders((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const isEmpty = root.children.length === 0 && root.files.length === 0;

  if (isEmpty) {
    return <div className="text-muted-foreground px-3 py-4 text-xs">No report files found.</div>;
  }

  return (
    <div className="flex flex-col gap-1">
      {root.children.map((child) => (
        <FolderNode
          key={child.name}
          node={child}
          pathPrefix={child.name}
          selectedPath={selectedPath}
          openFolders={openFolders}
          onToggle={toggleFolder}
          onSelect={onSelect}
          onDownloadFolder={onDownloadFolder}
          isDownloading={isDownloading}
        />
      ))}
      {root.files.map((file) => (
        <FileButton key={file.path} file={file} isSelected={file.path === selectedPath} onSelect={onSelect} />
      ))}
    </div>
  );
}

function FolderNode({
  node,
  pathPrefix,
  selectedPath,
  openFolders,
  onToggle,
  onSelect,
  onDownloadFolder,
  isDownloading,
}: {
  node: ReportTreeNode;
  pathPrefix: string;
  selectedPath: string | null;
  openFolders: Set<string>;
  onToggle: (key: string) => void;
  onSelect: (path: string) => void;
  onDownloadFolder: (folderPath: string) => void;
  isDownloading?: boolean;
}) {
  const isOpen = openFolders.has(pathPrefix);

  return (
    <Collapsible open={isOpen} onOpenChange={() => onToggle(pathPrefix)}>
      <div className="group flex items-center">
        <CollapsibleTrigger className="hover:bg-accent flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded px-2 py-1.5 text-xs font-semibold">
          <ChevronRightIcon
            className={cn("size-3 shrink-0 transition-transform duration-150", isOpen && "rotate-90")}
          />
          <FolderIcon className="text-muted-foreground size-3 shrink-0" />
          <span className="truncate">{node.name}</span>
        </CollapsibleTrigger>
        <button
          type="button"
          className="hover:bg-accent text-muted-foreground hover:text-foreground hidden size-6 shrink-0 items-center justify-center rounded group-hover:flex"
          title={`Download ${node.name}`}
          disabled={isDownloading}
          onClick={(e) => {
            e.stopPropagation();
            onDownloadFolder(pathPrefix);
          }}
        >
          {isDownloading ? <Loader2Icon className="size-3 animate-spin" /> : <DownloadIcon className="size-3" />}
        </button>
      </div>
      <CollapsibleContent>
        <div className="ml-3 flex flex-col gap-0.5 border-l pl-2">
          {node.children.map((child) => (
            <FolderNode
              key={child.name}
              node={child}
              pathPrefix={`${pathPrefix}/${child.name}`}
              selectedPath={selectedPath}
              openFolders={openFolders}
              onToggle={onToggle}
              onSelect={onSelect}
              onDownloadFolder={onDownloadFolder}
              isDownloading={isDownloading}
            />
          ))}
          {node.files.map((file) => (
            <FileButton key={file.path} file={file} isSelected={file.path === selectedPath} onSelect={onSelect} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function FileButton({
  file,
  isSelected,
  onSelect,
}: {
  file: ReportFileEntry;
  isSelected: boolean;
  onSelect: (path: string) => void;
}) {
  const filename = file.path.split("/").pop() ?? file.path;
  return (
    <button
      type="button"
      onClick={() => onSelect(file.path)}
      className={cn(
        "flex w-full items-center gap-1.5 truncate rounded px-2 py-1 text-left text-xs",
        isSelected
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      <ReportFileIcon mimeType={file.mime_type} />
      <span className="truncate">{filename}</span>
    </button>
  );
}
