// use-open-ai.ts
// import {convertCampaignToFacebookPayload} from "@/lib/utils";

import axios, { AxiosProgressEvent, CancelTokenSource } from "axios";
import { formatFileAsset } from "@/lib/utils";
import { FileAssetConfig } from "@/lib/types";
import { uploadFileApi } from "@/lib/api";
import { useState } from "react";
import { toast } from "sonner";

export const useApiUpload = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const uploadFile = async (
    formData: FormData,
    onUploadProgress: (progressEvent: AxiosProgressEvent) => void,
    cancelSource: CancelTokenSource,
  ) => {
    return uploadFileApi({ formData, onUploadProgress, cancelToken: cancelSource.token });
  };

  const doUploadFile = async ({ files }: { files: any[] }) => {
    setIsLoading(true);

    const fileUploadBatch = files.map((file) => {
      const formData = new FormData();
      // check file have base64 string
      if (typeof file === "string" && file.startsWith("data:")) {
        formData.append("bytes", file);
      } else {
        formData.append("file", file);
      }

      const cancelSource = axios.CancelToken.source();
      return uploadFile(
        formData,
        (progressEvent) => onUploadProgress(progressEvent, cancelSource),
        cancelSource,
      );
    });

    try {
      const results = await Promise.all(fileUploadBatch);
      const data: FileAssetConfig[] = results
        .map((result) => {
          const da = result.data;

          if (da.result !== "success") {
            toast.error("Error uploading file");
          } else {
            /* setUploadedFiles((prevUploadedFiles) => {
                return [...prevUploadedFiles, da.item];
              }); */
            return formatFileAsset(da.data.file);
          }
        })
        .filter((item) => item !== undefined);

      return {
        result: "success",
        files: data,
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error instanceof Error ? error.message : String(error));
      toast.error(
        "Failed to create queue: " + (error instanceof Error ? error.message : String(error)),
      );
      return {
        result: "error",
        message: error,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const onUploadProgress = (
    progressEvent: AxiosProgressEvent,
    // file: File,
    cancelSource: CancelTokenSource,
  ) => {
    const progress = Math.round((progressEvent.loaded / (progressEvent.total ?? 0)) * 100);

    if (progress === 100) {
      // console.log("Upload complete");
      return;
    }
    // console.log(file);
    // console.log(cancelSource);
    // console.log(progress);
  };

  return {
    isLoading,
    isError,
    doUploadFile,
  };
};
