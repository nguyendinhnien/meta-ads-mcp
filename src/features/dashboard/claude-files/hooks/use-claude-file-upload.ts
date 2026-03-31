import { useCallback, useState } from "react";
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

type UseClaudeFileUploadReturn = {
  uploadFile: (file: File, path?: string) => Promise<boolean>;
  uploadZip: (file: File) => Promise<boolean>;
  isUploading: boolean;
};

export function useClaudeFileUpload(): UseClaudeFileUploadReturn {
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = useCallback(
    async (file: File, path?: string): Promise<boolean> => {
      setIsUploading(true);
      try {
        const form = new FormData();
        form.append("file", file);
        if (path) form.append("path", path);
        await axiosInstance.post(
          `${generateBaseApiTrackingUrl()}/claude-files/upload`,
          form,
          { headers: { "Content-Type": "multipart/form-data" } },
        );
        return true;
      } catch {
        return false;
      } finally {
        setIsUploading(false);
      }
    },
    [],
  );

  const uploadZip = useCallback(
    async (file: File): Promise<boolean> => {
      setIsUploading(true);
      try {
        const form = new FormData();
        form.append("file", file);
        await axiosInstance.post(
          `${generateBaseApiTrackingUrl()}/claude-files/upload-zip`,
          form,
          { headers: { "Content-Type": "multipart/form-data" } },
        );
        return true;
      } catch {
        return false;
      } finally {
        setIsUploading(false);
      }
    },
    [],
  );

  return { uploadFile, uploadZip, isUploading };
}
