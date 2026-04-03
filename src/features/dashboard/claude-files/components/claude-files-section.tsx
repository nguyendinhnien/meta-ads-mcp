"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircleIcon, Loader2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useClaudeFiles,
  getFirstClaudeFilePath,
} from "../hooks/use-claude-files";
import { useClaudeFileContent } from "../hooks/use-claude-file-content";
import { useClaudeFileSave } from "../hooks/use-claude-file-save";
import { useDownloadClaudeFiles } from "../hooks/use-download-claude-files";
import { collectAllFiles } from "../utils/parse-claude-files-tree";
import { ClaudeFilesTree } from "./claude-files-tree";
import { ClaudeFilesEditor } from "./claude-files-editor";
import { ClaudeFilesUploadDialog } from "./claude-files-upload-dialog";
import { ClaudeFilesDeleteDialog } from "./claude-files-delete-dialog";
import type { DeleteTarget } from "./claude-files-delete-dialog";
import type { ClaudeFileEntry } from "../utils/parse-claude-files-tree";

type UploadMode = "file" | "zip";

export function ClaudeFilesSection() {
  const { root, totalFiles, isLoading, error, refetch } = useClaudeFiles();
  const {
    content,
    isLoading: isContentLoading,
    fetchContent,
  } = useClaudeFileContent();
  const { save, isSaving } = useClaudeFileSave();
  const allFiles = useMemo(() => collectAllFiles(root), [root]);
  const { downloadFolder, downloadFile, isDownloading } =
    useDownloadClaudeFiles(allFiles);

  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [editorContent, setEditorContent] = useState("");
  const [uploadMode, setUploadMode] = useState<UploadMode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Initial load
  useEffect(() => {
    refetch();
  }, [refetch]);

  // Auto-select first file once tree loads
  useEffect(() => {
    if (allFiles.length > 0 && selectedPath === null) {
      const first = getFirstClaudeFilePath(root);
      if (first) setSelectedPath(first);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFiles.length, selectedPath]);

  // Fetch content when selection changes
  useEffect(() => {
    if (selectedPath) {
      fetchContent(selectedPath);
    }
  }, [selectedPath, fetchContent]);

  // Sync fetched content into editor
  useEffect(() => {
    setEditorContent(content);
  }, [content]);

  const handleSelect = useCallback((path: string) => {
    setSelectedPath(path);
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedPath) return;
    const ok = await save(selectedPath, editorContent);
    if (ok) {
      toast.success("File saved.");
    } else {
      toast.error("Save failed. Please try again.");
    }
  }, [selectedPath, editorContent, save]);

  const handleDeleteFolder = useCallback((folderPath: string) => {
    setDeleteTarget({ path: folderPath, type: "folder" });
  }, []);

  const handleDeleteSuccess = useCallback(() => {
    if (
      deleteTarget &&
      selectedPath &&
      (selectedPath === deleteTarget.path ||
        selectedPath.startsWith(deleteTarget.path + "/"))
    ) {
      setSelectedPath(null);
      setEditorContent("");
    }
    setDeleteTarget(null);
    refetch();
  }, [refetch, deleteTarget, selectedPath]);

  const handleUploadSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  // Find the full ClaudeFileEntry for the selected path (needed by editor for mime_type)
  const selectedFile: ClaudeFileEntry | null = selectedPath
    ? (allFiles.find((f) => f.path === selectedPath) ?? null)
    : null;

  const isEmpty = root.children.length === 0 && root.files.length === 0;

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Left tree panel */}
      <div className="w-[220px] shrink-0 border-r flex flex-col overflow-hidden">
        {/* Panel header with upload buttons */}
        <div className="flex items-center justify-between px-3 py-2 border-b shrink-0 gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Claude Files
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              title="Upload file"
              onClick={() => setUploadMode("file")}
            >
              <UploadIcon className="size-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-6 text-[10px] px-1.5"
              title="Upload Archive"
              onClick={() => setUploadMode("zip")}
            >
              ZIP
            </Button>
          </div>
        </div>

        {/* Tree body */}
        <div className="flex-1 overflow-y-auto p-2">
          {isLoading && (
            <div className="flex items-center gap-2 px-2 py-3 text-xs text-muted-foreground">
              <Loader2Icon className="size-3 animate-spin" />
              Loading…
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2 px-2 py-3 text-xs text-destructive">
              <AlertCircleIcon className="size-3 mt-0.5 shrink-0" />
              {error}
            </div>
          )}
          {!isLoading && !error && (
            <ClaudeFilesTree
              root={root}
              selectedPath={selectedPath}
              onSelect={handleSelect}
              onDeleteFolder={handleDeleteFolder}
              onDownloadFolder={downloadFolder}
              isDownloading={isDownloading}
            />
          )}
        </div>

        {/* Footer: file count */}
        {!isLoading && !error && !isEmpty && (
          <div className="px-3 py-1.5 border-t text-[10px] text-muted-foreground shrink-0">
            {totalFiles} file{totalFiles !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Right editor panel */}
      <div className="flex flex-col flex-1 min-h-0 min-w-0">
        <ClaudeFilesEditor
          selectedFile={selectedFile}
          content={editorContent}
          isContentLoading={isContentLoading}
          isSaving={isSaving}
          isDownloading={isDownloading}
          onChange={setEditorContent}
          onSave={handleSave}
          onDownload={() => selectedPath && downloadFile(selectedPath)}
          onDeleteRequest={() =>
            selectedPath
              ? setDeleteTarget({ path: selectedPath, type: "file" })
              : undefined
          }
        />
      </div>

      {/* Dialogs */}
      <ClaudeFilesUploadDialog
        mode={uploadMode}
        defaultPath={
          selectedPath?.includes("/")
            ? selectedPath.replace(/\/[^/]*$/, "")
            : ""
        }
        onClose={() => setUploadMode(null)}
        onSuccess={handleUploadSuccess}
      />
      <ClaudeFilesDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}
