"use client";

import { useEffect, useState } from "react";

import dynamic from "next/dynamic";

import { DownloadIcon, Loader2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { useReportFileContent } from "../hooks/use-report-file-content";
import { mimeTypeToMonacoLanguage } from "../utils/parse-report-tree";
import type { ReportFileEntry } from "../utils/parse-report-tree";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="text-muted-foreground flex flex-1 items-center justify-center gap-2 text-xs">
      <Loader2Icon className="size-3 animate-spin" />
      Loading editor…
    </div>
  ),
});

const BASE_URL = process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";

type ReportsViewerProps = {
  selectedFile: ReportFileEntry | null;
  onDownload?: () => void;
  isDownloading?: boolean;
};

/**
 * Determines the viewer category from a mime type string.
 */
function getViewerType(mimeType: string): "html" | "image" | "text" | "unsupported" {
  if (mimeType === "text/html") return "html";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("text/") || mimeType === "application/json") return "text";
  return "unsupported";
}

export function ReportsViewer({ selectedFile, onDownload, isDownloading }: ReportsViewerProps) {
  if (!selectedFile) {
    return (
      <div className="text-muted-foreground flex flex-1 items-center justify-center text-xs">
        Select a file from the list
      </div>
    );
  }

  const viewerType = getViewerType(selectedFile.mime_type);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ViewerHeader file={selectedFile} viewerType={viewerType} onDownload={onDownload} isDownloading={isDownloading} />
      <div className="relative flex min-h-0 flex-1">
        {viewerType === "html" && <HtmlViewer file={selectedFile} />}
        {viewerType === "image" && <ImageViewer file={selectedFile} />}
        {viewerType === "text" && <TextViewer file={selectedFile} />}
        {viewerType === "unsupported" && <UnsupportedViewer />}
      </div>
    </div>
  );
}

function ViewerHeader({
  file,
  viewerType,
  onDownload,
  isDownloading,
}: {
  file: ReportFileEntry;
  viewerType: string;
  onDownload?: () => void;
  isDownloading?: boolean;
}) {
  const parts = file.path.split("/");
  const filename = parts.pop() ?? file.path;

  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
      <div className="flex min-w-0 items-center gap-1 text-xs">
        {parts.map((part, i) => (
          <span key={i} className="text-muted-foreground flex items-center gap-1">
            {i > 0 && <span>›</span>}
            <span className="truncate">{part}</span>
          </span>
        ))}
        {parts.length > 0 && <span className="text-muted-foreground">›</span>}
        <span className="truncate font-medium">{filename}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {onDownload && (
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onDownload} disabled={isDownloading}>
            {isDownloading ? (
              <Loader2Icon className="mr-1 size-3 animate-spin" />
            ) : (
              <DownloadIcon className="mr-1 size-3" />
            )}
            Download
          </Button>
        )}
        <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
          {viewerType}
        </Badge>
      </div>
    </div>
  );
}

function HtmlViewer({ file }: { file: ReportFileEntry }) {
  const [isLoading, setIsLoading] = useState(true);
  const src = `${BASE_URL}/api/v1/agent/files/${encodeURIComponent(file.path)}`;

  return (
    <>
      {isLoading && (
        <div className="bg-background/60 absolute inset-0 z-10 flex items-center justify-center">
          <Loader2Icon className="text-muted-foreground size-5 animate-spin" />
        </div>
      )}
      <iframe
        key={src}
        src={src}
        className="h-full w-full border-0"
        onLoad={() => setIsLoading(false)}
        title={file.path}
      />
    </>
  );
}

function ImageViewer({ file }: { file: ReportFileEntry }) {
  const [isLoading, setIsLoading] = useState(true);
  const src = `${BASE_URL}/api/v1/agent/files/${encodeURIComponent(file.path)}`;

  return (
    <div className="bg-muted/20 flex flex-1 items-center justify-center overflow-auto p-4">
      {isLoading && (
        <div className="bg-background/60 absolute inset-0 z-10 flex items-center justify-center">
          <Loader2Icon className="text-muted-foreground size-5 animate-spin" />
        </div>
      )}
      <img
        src={src}
        alt={file.path}
        className="max-h-full max-w-full object-contain"
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
}

function TextViewer({ file }: { file: ReportFileEntry }) {
  const { content, isLoading, fetchContent } = useReportFileContent();
  const language = mimeTypeToMonacoLanguage(file.mime_type);

  useEffect(() => {
    fetchContent(file.path);
  }, [file.path, fetchContent]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1">
        {isLoading && (
          <div className="bg-background/60 absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon className="text-muted-foreground size-4 animate-spin" />
          </div>
        )}
        <MonacoEditor
          height="100%"
          language={language}
          value={content}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
      <div className="bg-muted/30 flex shrink-0 items-center border-t px-3 py-0.5">
        <span className="text-muted-foreground text-[10px] capitalize">{language}</span>
      </div>
    </div>
  );
}

function UnsupportedViewer() {
  return (
    <div className="text-muted-foreground flex flex-1 items-center justify-center text-xs">
      Preview not available for this file type.
    </div>
  );
}
