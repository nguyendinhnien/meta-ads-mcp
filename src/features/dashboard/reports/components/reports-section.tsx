"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircleIcon, Loader2Icon } from "lucide-react";
import {
  useReportFiles,
  getFirstReportPath,
} from "../hooks/use-report-files";
import { useDownloadReportFiles } from "../hooks/use-download-report-files";
import { collectAllReportFiles } from "../utils/parse-report-tree";
import { ReportsTree } from "./reports-tree";
import { ReportsViewer } from "./reports-viewer";
import type { ReportFileEntry } from "../utils/parse-report-tree";

export function ReportsSection() {
  const { root, totalFiles, isLoading, error, refetch } = useReportFiles();
  const allFiles = useMemo(() => collectAllReportFiles(root), [root]);
  const { downloadFolder, downloadFile, isDownloading } =
    useDownloadReportFiles(allFiles);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    if (allFiles.length > 0 && selectedPath === null) {
      const first = getFirstReportPath(root);
      if (first) setSelectedPath(first);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFiles.length, selectedPath]);

  const handleSelect = useCallback((path: string) => {
    setSelectedPath(path);
  }, []);

  const selectedFile: ReportFileEntry | null = selectedPath
    ? (allFiles.find((f) => f.path === selectedPath) ?? null)
    : null;

  const isEmpty = root.children.length === 0 && root.files.length === 0;

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Left tree panel */}
      <div className="w-[220px] shrink-0 border-r flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b shrink-0">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Report Files
          </span>
        </div>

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
            <ReportsTree
              root={root}
              selectedPath={selectedPath}
              onSelect={handleSelect}
              onDownloadFolder={downloadFolder}
              isDownloading={isDownloading}
            />
          )}
        </div>

        {!isLoading && !error && !isEmpty && (
          <div className="px-3 py-1.5 border-t text-[10px] text-muted-foreground shrink-0">
            {totalFiles} file{totalFiles !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Right viewer panel */}
      <div className="flex flex-col flex-1 min-h-0 min-w-0">
        <ReportsViewer
          selectedFile={selectedFile}
          onDownload={
            selectedPath ? () => downloadFile(selectedPath) : undefined
          }
          isDownloading={isDownloading}
        />
      </div>
    </div>
  );
}
