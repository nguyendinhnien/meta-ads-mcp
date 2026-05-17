"use client";

import { useState } from "react";

import dynamic from "next/dynamic";

import { DownloadIcon, Loader2Icon, SaveIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { mimeTypeToMonacoLanguage } from "../utils/parse-claude-files-tree";
import type { ClaudeFileEntry } from "../utils/parse-claude-files-tree";

// Lazy-load Monaco to avoid SSR crash (Monaco uses browser APIs)
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="text-muted-foreground flex flex-1 items-center justify-center gap-2 text-xs">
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
      <div className="text-muted-foreground flex flex-1 items-center justify-center text-xs">
        Select a file from the tree to view or edit it.
      </div>
    );
  }

  const parts = selectedFile.path.split("/");
  const filename = parts.pop() ?? selectedFile.path;
  const folder = parts.join("/") || null;
  const language = mimeTypeToMonacoLanguage(selectedFile.mime_type);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs">
          {folder && (
            <>
              <span className="text-muted-foreground truncate">{folder}</span>
              <span className="text-muted-foreground">/</span>
            </>
          )}
          <span className="truncate font-medium">{filename}</span>
          <Badge variant="outline" className="ml-1 shrink-0 px-1.5 py-0 text-[10px]">
            {language}
          </Badge>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onDownload} disabled={isDownloading}>
            {isDownloading ? (
              <Loader2Icon className="mr-1 size-3 animate-spin" />
            ) : (
              <DownloadIcon className="mr-1 size-3" />
            )}
            Download
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive border-destructive/30 hover:bg-destructive/10 h-7 text-xs"
            onClick={onDeleteRequest}
          >
            <Trash2Icon className="mr-1 size-3" />
            Delete
          </Button>
          <Button size="sm" className="h-7 text-xs" onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2Icon className="mr-1 size-3 animate-spin" /> : <SaveIcon className="mr-1 size-3" />}
            Save
          </Button>
        </div>
      </div>

      {/* Editor body */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {isContentLoading && (
          <div className="bg-background/60 absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon className="text-muted-foreground size-4 animate-spin" />
          </div>
        )}
        <div className="absolute inset-0">
          <MonacoEditor
            height="100%"
            width="100%"
            language={language}
            value={content}
            theme="vs-dark"
            onChange={(val) => onChange(val ?? "")}
            onMount={(editor) => {
              // Monaco calls editor.dispose() on unmount via @monaco-editor/react,
              // which cleans up all listeners including this one.
              editor.onDidChangeCursorPosition((e) => {
                setCursorInfo(`Ln ${e.position.lineNumber}, Col ${e.position.column}`);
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
      </div>

      {/* Status bar */}
      <div className="bg-muted/30 flex shrink-0 items-center justify-between border-t px-3 py-0.5">
        <span className="text-muted-foreground text-[10px] capitalize">{language}</span>
        <span className="text-muted-foreground text-[10px]">{cursorInfo}</span>
      </div>
    </div>
  );
}
