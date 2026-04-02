"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { DownloadIcon, Loader2Icon, SaveIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mimeTypeToMonacoLanguage } from "../utils/parse-claude-files-tree";
import type { ClaudeFileEntry } from "../utils/parse-claude-files-tree";

// Lazy-load Monaco to avoid SSR crash (Monaco uses browser APIs)
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center text-muted-foreground text-xs gap-2">
      <Loader2Icon className="size-3 animate-spin" />
      Loading editor…
    </div>
  ),
});

type ClaudeFilesEditorProps = {
  selectedFile: ClaudeFileEntry | null;
  content: string;
  isContentLoading: boolean;
  isSaving: boolean;
  isDownloading?: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onDownload: () => void;
  onDeleteRequest: () => void;
};

export function ClaudeFilesEditor({
  selectedFile,
  content,
  isContentLoading,
  isSaving,
  isDownloading,
  onChange,
  onSave,
  onDownload,
  onDeleteRequest,
}: ClaudeFilesEditorProps) {
  const [cursorInfo, setCursorInfo] = useState("Ln 1, Col 1");

  if (!selectedFile) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
        Select a file from the tree to view or edit it.
      </div>
    );
  }

  const parts = selectedFile.path.split("/");
  const filename = parts.pop() ?? selectedFile.path;
  const folder = parts.join("/") || null;
  const language = mimeTypeToMonacoLanguage(selectedFile.mime_type);

  return (
    <div className="flex flex-col flex-1 min-h-0 min-w-0">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b shrink-0 gap-2">
        <div className="flex items-center gap-1.5 text-xs min-w-0">
          {folder && (
            <>
              <span className="text-muted-foreground truncate">{folder}</span>
              <span className="text-muted-foreground">/</span>
            </>
          )}
          <span className="font-medium truncate">{filename}</span>
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 ml-1 shrink-0"
          >
            {language}
          </Badge>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={onDownload}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <Loader2Icon className="size-3 mr-1 animate-spin" />
            ) : (
              <DownloadIcon className="size-3 mr-1" />
            )}
            Download
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
            onClick={onDeleteRequest}
          >
            <Trash2Icon className="size-3 mr-1" />
            Delete
          </Button>
          <Button
            size="sm"
            className="h-7 text-xs"
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2Icon className="size-3 mr-1 animate-spin" />
            ) : (
              <SaveIcon className="size-3 mr-1" />
            )}
            Save
          </Button>
        </div>
      </div>

      {/* Editor body */}
      <div className="flex flex-1 min-h-0 relative">
        {isContentLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
            <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
          </div>
        )}
        <MonacoEditor
          height="100%"
          language={language}
          value={content}
          theme="vs-dark"
          onChange={(val) => onChange(val ?? "")}
          onMount={(editor) => {
            // Monaco calls editor.dispose() on unmount via @monaco-editor/react,
            // which cleans up all listeners including this one.
            editor.onDidChangeCursorPosition((e) => {
              setCursorInfo(
                `Ln ${e.position.lineNumber}, Col ${e.position.column}`,
              );
            });
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between px-3 py-0.5 border-t bg-muted/30 shrink-0">
        <span className="text-[10px] text-muted-foreground capitalize">
          {language}
        </span>
        <span className="text-[10px] text-muted-foreground">{cursorInfo}</span>
      </div>
    </div>
  );
}
