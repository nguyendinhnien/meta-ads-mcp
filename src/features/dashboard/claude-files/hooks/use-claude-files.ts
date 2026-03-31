import { useCallback, useState } from "react";
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";
import {
  parseClaudeFilesTree,
  getFirstClaudeFilePath,
} from "../utils/parse-claude-files-tree";
import type {
  ClaudeFileEntry,
  ClaudeFileTreeNode,
} from "../utils/parse-claude-files-tree";

const EMPTY_ROOT: ClaudeFileTreeNode = {
  name: "__root__",
  children: [],
  files: [],
};

type UseClaudeFilesReturn = {
  root: ClaudeFileTreeNode;
  totalFiles: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useClaudeFiles(): UseClaudeFilesReturn {
  const [root, setRoot] = useState<ClaudeFileTreeNode>(EMPTY_ROOT);
  const [totalFiles, setTotalFiles] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const url = `${generateBaseApiTrackingUrl()}/claude-files/files`;
      const res = await axiosInstance.get<{
        total: number;
        files: ClaudeFileEntry[];
      }>(url);
      setRoot(parseClaudeFilesTree(res.data.files));
      setTotalFiles(res.data.total);
    } catch {
      setError("Failed to load claude files.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { root, totalFiles, isLoading, error, refetch };
}

export { getFirstClaudeFilePath };
