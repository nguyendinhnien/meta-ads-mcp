import { useCallback, useState } from "react";

import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

import { getFirstReportPath, parseReportTree } from "../utils/parse-report-tree";
import type { ReportFileEntry, ReportTreeNode } from "../utils/parse-report-tree";

const EMPTY_ROOT: ReportTreeNode = { name: "__root__", children: [], files: [] };

type UseReportFilesReturn = {
  root: ReportTreeNode;
  totalFiles: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useReportFiles(): UseReportFilesReturn {
  const [root, setRoot] = useState<ReportTreeNode>(EMPTY_ROOT);
  const [totalFiles, setTotalFiles] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const url = `${generateBaseApiTrackingUrl()}/agent/files`;
      const res = await axiosInstance.get<{
        total: number;
        files: ReportFileEntry[];
      }>(url);
      setRoot(parseReportTree(res.data.files));
      setTotalFiles(res.data.total);
    } catch {
      setError("Failed to load report files.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { root, totalFiles, isLoading, error, refetch };
}

export { getFirstReportPath };
