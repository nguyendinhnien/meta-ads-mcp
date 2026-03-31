import { useCallback, useState } from "react";
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

type UseClaudeFileSaveReturn = {
  save: (path: string, content: string) => Promise<boolean>;
  isSaving: boolean;
};

export function useClaudeFileSave(): UseClaudeFileSaveReturn {
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(
    async (path: string, content: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        const url = `${generateBaseApiTrackingUrl()}/claude-files/files/${encodeURIComponent(path)}`;
        await axiosInstance.put(url, { content });
        return true;
      } catch {
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  return { save, isSaving };
}
