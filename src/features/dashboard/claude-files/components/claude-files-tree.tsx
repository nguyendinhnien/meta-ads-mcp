"use client";

import { useEffect, useState } from "react";
import {
  ChevronRightIcon,
  CodeIcon,
  FileIcon,
  FileTextIcon,
  DownloadIcon,
  FolderIcon,
  Loader2Icon,
  SettingsIcon,
  Trash2Icon,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type {
  ClaudeFileEntry,
  ClaudeFileTreeNode,
} from "../utils/parse-claude-files-tree";

type ClaudeFilesTreeProps = {
  root: ClaudeFileTreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  onDeleteFolder: (folderPath: string) => void;
  onDownloadFolder: (folderPath: string) => void;
  isDownloading?: boolean;
};

function ClaudeFileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === "text/markdown")
    return (
      <FileTextIcon className="size-3 shrink-0 text-muted-foreground" />
    );
  if (mimeType === "text/x-python")
    return <CodeIcon className="size-3 shrink-0 text-muted-foreground" />;
  if (mimeType === "text/yaml")
    return (
      <SettingsIcon className="size-3 shrink-0 text-muted-foreground" />
    );
  return <FileIcon className="size-3 shrink-0 text-muted-foreground" />;
}

/**
 * Check if a tree node (or any descendant) contains the selected path.
 */
function nodeContainsPath(node: ClaudeFileTreeNode, path: string): boolean {
  if (node.files.some((f) => f.path === path)) return true;
  return node.children.some((child) => nodeContainsPath(child, path));
}

export function ClaudeFilesTree({
  root,
  selectedPath,
  onSelect,
  onDeleteFolder,
  onDownloadFolder,
  isDownloading,
}: ClaudeFilesTreeProps) {
  // Auto-expand folders containing the selected file, or the first top-level folder
  const getDefaultOpen = () => {
    if (selectedPath) {
      return root.children
        .filter((c) => nodeContainsPath(c, selectedPath))
        .map((c) => c.name);
    }
    return root.children.length > 0 ? [root.children[0].name] : [];
  };

  const [openFolders, setOpenFolders] = useState<Set<string>>(
    () => new Set(getDefaultOpen()),
  );

  useEffect(() => {
    if (root.children.length === 0) return;
    setOpenFolders((prev) => {
      if (prev.size > 0) return prev;
      return new Set([root.children[0].name]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root.children.length]);

  // When selectedPath changes, expand all ancestor folders
  useEffect(() => {
    if (!selectedPath) return;
    const segments = selectedPath.split("/");
    if (segments.length <= 1) return; // root-level file, no folder to expand

    setOpenFolders((prev) => {
      const next = new Set(prev);
      // Build each ancestor folder key and add it
      // For "a/b/c/file.md", we need to open "a", "a/b", "a/b/c"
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

  const isEmpty =
    root.children.length === 0 && root.files.length === 0;

  if (isEmpty) {
    return (
      <div className="px-3 py-4 text-xs text-muted-foreground">
        No files found.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {/* Root-level folders */}
      {root.children.map((child) => (
        <FolderNode
          key={child.name}
          node={child}
          pathPrefix={child.name}
          selectedPath={selectedPath}
          openFolders={openFolders}
          onToggle={toggleFolder}
          onSelect={onSelect}
          onDeleteFolder={onDeleteFolder}
          onDownloadFolder={onDownloadFolder}
          isDownloading={isDownloading}
        />
      ))}
      {/* Root-level files */}
      {root.files.map((file) => (
        <FileButton
          key={file.path}
          file={file}
          isSelected={file.path === selectedPath}
          onSelect={onSelect}
        />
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
  onDeleteFolder,
  onDownloadFolder,
  isDownloading,
}: {
  node: ClaudeFileTreeNode;
  pathPrefix: string;
  selectedPath: string | null;
  openFolders: Set<string>;
  onToggle: (key: string) => void;
  onSelect: (path: string) => void;
  onDeleteFolder: (folderPath: string) => void;
  onDownloadFolder: (folderPath: string) => void;
  isDownloading?: boolean;
}) {
  const isOpen = openFolders.has(pathPrefix);

  return (
    <Collapsible open={isOpen} onOpenChange={() => onToggle(pathPrefix)}>
      <div className="group flex items-center">
        <CollapsibleTrigger className="flex flex-1 items-center gap-1.5 rounded px-2 py-1.5 text-xs font-semibold hover:bg-accent cursor-pointer min-w-0">
          <ChevronRightIcon
            className={cn(
              "size-3 shrink-0 transition-transform duration-150",
              isOpen && "rotate-90",
            )}
          />
          <FolderIcon className="size-3 shrink-0 text-muted-foreground" />
          <span className="truncate">{node.name}</span>
        </CollapsibleTrigger>
        <button
          type="button"
          className="hidden group-hover:flex items-center justify-center size-6 shrink-0 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
          title={`Download ${node.name}`}
          disabled={isDownloading}
          onClick={(e) => {
            e.stopPropagation();
            onDownloadFolder(pathPrefix);
          }}
        >
          {isDownloading ? (
            <Loader2Icon className="size-3 animate-spin" />
          ) : (
            <DownloadIcon className="size-3" />
          )}
        </button>
        <button
          type="button"
          className="hidden group-hover:flex items-center justify-center size-6 shrink-0 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
          title={`Delete ${node.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onDeleteFolder(pathPrefix);
          }}
        >
          <Trash2Icon className="size-3" />
        </button>
      </div>
      <CollapsibleContent>
        <div className="ml-3 flex flex-col gap-0.5 border-l pl-2">
          {/* Sub-folders first */}
          {node.children.map((child) => (
            <FolderNode
              key={child.name}
              node={child}
              pathPrefix={`${pathPrefix}/${child.name}`}
              selectedPath={selectedPath}
              openFolders={openFolders}
              onToggle={onToggle}
              onSelect={onSelect}
              onDeleteFolder={onDeleteFolder}
              onDownloadFolder={onDownloadFolder}
              isDownloading={isDownloading}
            />
          ))}
          {/* Then files */}
          {node.files.map((file) => (
            <FileButton
              key={file.path}
              file={file}
              isSelected={file.path === selectedPath}
              onSelect={onSelect}
            />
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
  file: ClaudeFileEntry;
  isSelected: boolean;
  onSelect: (path: string) => void;
}) {
  const filename = file.path.split("/").pop() ?? file.path;
  return (
    <button
      type="button"
      onClick={() => onSelect(file.path)}
      className={cn(
        "flex w-full items-center gap-1.5 rounded px-2 py-1 text-xs text-left truncate",
        isSelected
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      <ClaudeFileIcon mimeType={file.mime_type} />
      <span className="truncate">{filename}</span>
    </button>
  );
}
