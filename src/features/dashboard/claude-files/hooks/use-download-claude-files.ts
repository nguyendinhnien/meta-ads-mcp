import { useCallback, useState } from "react";
import { toast } from "sonner";
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";
import {
  downloadFolderAsZip,
  downloadFileAsBlob,
} from "@/lib/utils/download-as-zip";
import type { ClaudeFileEntry } from "../utils/parse-claude-files-tree";

type UseDownloadClaudeFilesReturn = {
  downloadFolder: (folderPath: string) => Promise<void>;
  downloadFile: (filePath: string) => Promise<void>;
  isDownloading: boolean;
};

async function fetchFileContent(path: string): Promise<string> {
  const url = `${generateBaseApiTrackingUrl()}/claude-files/files/${encodeURIComponent(path)}`;
  const res = await axiosInstance.get<string>(url, {
    transformResponse: (data) => data,
  });
  return res.data;
}

export function useDownloadClaudeFiles(
  allFiles: ClaudeFileEntry[],
): UseDownloadClaudeFilesReturn {
  const [isDownloading, setIsDownloading] = useState(false);

  const downloadFolder = useCallback(
    async (folderPath: string) => {
      const folderFiles = allFiles.filter(
        (f) =>
          f.path === folderPath || f.path.startsWith(folderPath + "/"),
      );

      if (folderFiles.length === 0) {
        toast.info("No files to download");
        return;
      }

      const folderName = folderPath.split("/").pop() ?? folderPath;
      setIsDownloading(true);
      toast.info(`Downloading ${folderName}...`);

      try {
        const results = await Promise.allSettled(
          folderFiles.map(async (f) => ({
            path: f.path.startsWith(folderPath + "/")
              ? f.path.slice(folderPath.length + 1)
              : f.path.split("/").pop() ?? f.path,
            content: await fetchFileContent(f.path),
          })),
        );

        const files = results
          .filter(
            (r): r is PromiseFulfilledResult<{ path: string; content: string }> =>
              r.status === "fulfilled",
          )
          .map((r) => r.value);

        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          toast.warning(`${failed} file(s) could not be fetched and were skipped.`);
        }

        if (files.length === 0) {
          toast.error("All file downloads failed.");
          return;
        }

        await downloadFolderAsZip(folderName, files);
        toast.success(`Downloaded ${folderName}.zip`);
      } catch {
        toast.error("Download failed. Please try again.");
      } finally {
        setIsDownloading(false);
      }
    },
    [allFiles],
  );

  const downloadFile = useCallback(async (filePath: string) => {
    const filename = filePath.split("/").pop() ?? filePath;
    setIsDownloading(true);

    try {
      const content = await fetchFileContent(filePath);
      downloadFileAsBlob(filename, content);
      toast.success(`Downloaded ${filename}`);
    } catch {
      toast.error("Download failed. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  }, []);

  return { downloadFolder, downloadFile, isDownloading };
}
