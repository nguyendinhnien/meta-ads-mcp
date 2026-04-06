import { useCallback, useState } from "react";

import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

type UseReportFileContentReturn = {
  content: string;
  isLoading: boolean;
  error: string | null;
  fetchContent: (path: string) => Promise<void>;
};

export function useReportFileContent(): UseReportFileContentReturn {
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = useCallback(async (path: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const url = `${generateBaseApiTrackingUrl()}/agent/files/${encodeURIComponent(path)}`;
      const res = await axiosInstance.get<string>(url, {
        transformResponse: (data) => data,
      });
      setContent(res.data);
    } catch {
      setError("Failed to load file content.");
      setContent("");
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { content, isLoading, error, fetchContent };
}
