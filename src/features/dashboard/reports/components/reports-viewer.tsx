"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mimeTypeToMonacoLanguage } from "../utils/parse-report-tree";
import { useReportFileContent } from "../hooks/use-report-file-content";
import type { ReportFileEntry } from "../utils/parse-report-tree";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center text-muted-foreground text-xs gap-2">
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

export function ReportsViewer({
  selectedFile,
  onDownload,
  isDownloading,
}: ReportsViewerProps) {
  if (!selectedFile) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
        Select a file from the list
      </div>
    );
  }

  const viewerType = getViewerType(selectedFile.mime_type);

  return (
    <div className="flex flex-col flex-1 min-h-0 min-w-0">
      <ViewerHeader
        file={selectedFile}
        viewerType={viewerType}
        onDownload={onDownload}
        isDownloading={isDownloading}
      />
      <div className="flex flex-1 min-h-0 relative">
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
    <div className="flex items-center justify-between px-3 py-2 border-b shrink-0 gap-2">
      <div className="flex items-center gap-1 text-xs min-w-0">
        {parts.map((part, i) => (
          <span key={i} className="text-muted-foreground flex items-center gap-1">
            {i > 0 && <span>›</span>}
            <span className="truncate">{part}</span>
          </span>
        ))}
        {parts.length > 0 && <span className="text-muted-foreground">›</span>}
        <span className="font-medium truncate">{filename}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onDownload && (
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
        )}
        <Badge
          variant="outline"
          className="text-[10px] px-1.5 py-0 shrink-0"
        >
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
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      )}
      <iframe
        key={src}
        src={src}
        className="w-full h-full border-0"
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
    <div className="flex flex-1 items-center justify-center overflow-auto p-4 bg-muted/20">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      )}
      <img
        src={src}
        alt={file.path}
        className="max-w-full max-h-full object-contain"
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
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex flex-1 min-h-0 relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
            <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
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
      <div className="flex items-center px-3 py-0.5 border-t bg-muted/30 shrink-0">
        <span className="text-[10px] text-muted-foreground capitalize">
          {language}
        </span>
      </div>
    </div>
  );
}

function UnsupportedViewer() {
  return (
    <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
      Preview not available for this file type.
    </div>
  );
}
