"use client";

import { AudioWaveformIcon, FileIcon, FileImageIcon, FolderArchiveIcon, Loader2Icon, UploadCloudIcon, VideoIcon, XIcon } from "lucide-react";
import axios, { CancelTokenSource } from "axios";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { FileAssetConfig } from "@/lib/types";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

import { collectErrorLog, formatFileAsset } from "@/lib/utils";
import { getS3UploadUrlApi, registerFileV2Api } from "@/lib/api";

// Parse X-Amz-SignedHeaders from presigned URL to know which headers were signed
function getSignedHeaders(url: string): string[] {
  try {
    const urlObj = new URL(url);
    const signed = urlObj.searchParams.get("X-Amz-SignedHeaders");
    return signed ? signed.split(";") : [];
  } catch {
    return [];
  }
}

// Parse query params from presigned URL (e.g., x-amz-acl=private)
function getPresignedQueryParam(url: string, param: string): string | null {
  try {
    return new URL(url).searchParams.get(param);
  } catch {
    return null;
  }
}

// Upload file to S3 presigned URL using XMLHttpRequest
// Only sends headers that match X-Amz-SignedHeaders to avoid signature mismatch
function uploadToS3(
  url: string,
  file: File,
  onProgress: (loaded: number, total: number) => void,
  abortSignal?: { cancelled: boolean },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);

    // Only set headers that were signed in the presigned URL
    const signedHeaders = getSignedHeaders(url);

    // If x-amz-acl was signed, must send it as header
    if (signedHeaders.includes("x-amz-acl")) {
      const aclValue = getPresignedQueryParam(url, "x-amz-acl") || "private";
      xhr.setRequestHeader("x-amz-acl", aclValue);
    }

    // Only set Content-Type if it was part of signed headers
    if (signedHeaders.includes("content-type")) {
      xhr.setRequestHeader("Content-Type", file.type);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`S3 upload failed with HTTP ${xhr.status}: ${xhr.statusText}`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during S3 upload"));
    xhr.ontimeout = () => reject(new Error("S3 upload timed out"));
    xhr.timeout = 0;

    if (abortSignal) {
      const checkCancel = setInterval(() => {
        if (abortSignal.cancelled) {
          xhr.abort();
          clearInterval(checkCancel);
          reject(new Error("Upload cancelled"));
        }
      }, 500);
      xhr.onloadend = () => clearInterval(checkCancel);
    }

    xhr.send(file);
  });
}

interface FileUploadProgress {
  progress: number;
  File: File;
  source: CancelTokenSource | null;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  uploadId: string;
}

enum FileTypes {
  Image = "image",
  Pdf = "pdf",
  Audio = "audio",
  Video = "video",
  Other = "other",
}

const ImageColor = { bgColor: "bg-purple-600", fillColor: "fill-purple-600" };
const PdfColor = { bgColor: "bg-blue-400", fillColor: "fill-blue-400" };
const AudioColor = { bgColor: "bg-yellow-400", fillColor: "fill-yellow-400" };
const VideoColor = { bgColor: "bg-green-400", fillColor: "fill-green-400" };
const OtherColor = { bgColor: "bg-gray-400", fillColor: "fill-gray-400" };

interface ImageUploadV2Props {
  workspaceCode: string;
  filesExist: FileAssetConfig[];
  multiple?: boolean;
  onSave: (files: FileAssetConfig[]) => void;
}

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

export default function ImageUploadV2({ filesExist, onSave, multiple = true }: ImageUploadV2Props) {
  const [uploadedFiles] = useState<FileAssetConfig[]>(filesExist);
  const [filesToUpload, setFilesToUpload] = useState<FileUploadProgress[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);

  const getFileIconAndColor = (file: FileAssetConfig | File) => {
    const fileType = "fileType" in file ? file.fileType : file.type;
    if (fileType.includes(FileTypes.Image)) {
      return { icon: <FileImageIcon size={40} className={ImageColor.fillColor} />, color: ImageColor.bgColor };
    }
    if (fileType.includes(FileTypes.Pdf)) {
      return { icon: <FileIcon size={40} className={PdfColor.fillColor} />, color: PdfColor.bgColor };
    }
    if (fileType.includes(FileTypes.Audio)) {
      return { icon: <AudioWaveformIcon size={40} className={AudioColor.fillColor} />, color: AudioColor.bgColor };
    }
    if (fileType.includes(FileTypes.Video)) {
      return { icon: <VideoIcon size={40} className={VideoColor.fillColor} />, color: VideoColor.bgColor };
    }
    return { icon: <FolderArchiveIcon size={40} className={OtherColor.fillColor} />, color: OtherColor.bgColor };
  };

  const updateFileProgress = (uploadId: string, updates: Partial<FileUploadProgress>) => {
    setFilesToUpload((prev) =>
      prev.map((item) => (item.uploadId === uploadId ? { ...item, ...updates } : item))
    );
  };

  const getUploadErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const serverMessage = error.response?.data?.message || error.response?.data?.error;
      const statusText = error.response?.statusText;

      if (status === 502 || status === 504) return `Server gateway error (${status}). File may be too large or server timed out.`;
      if (status === 413) return "File too large - server rejected the upload.";
      if (serverMessage) return `Server error ${status}: ${serverMessage}`;
      if (status) return `Upload failed with HTTP ${status} ${statusText || ""}`.trim();
      if (error.code === "ERR_NETWORK") return "Network error - connection lost during upload.";
      return error.message || "Unknown upload error";
    }
    if (error instanceof Error) return error.message;
    return "Unknown upload error";
  };

  // Upload a single file via S3 presigned URL flow with retry
  const uploadFileV2WithRetry = async (
    file: File,
    cancelSource: CancelTokenSource,
    uploadId: string,
  ) => {
    const abortSignal = { cancelled: false };

    // Link axios cancel token to our abort signal
    cancelSource.token.promise.then(() => { abortSignal.cancelled = true; });

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        // Step 1: Get presigned upload URL from /v2/file/s3
        updateFileProgress(uploadId, { progress: 5, status: 'uploading' });
        const s3Response = await getS3UploadUrlApi({
          fileName: file.name,
          fileType: file.type,
        });
        const { upload_url, file_path } = s3Response.data.data;

        // Step 2: Upload file to S3 via XMLHttpRequest
        // Only sends headers matching X-Amz-SignedHeaders (avoids signature mismatch)
        await uploadToS3(
          upload_url,
          file,
          (loaded, total) => {
            let progress = Math.round((loaded / total) * 100);
            // Scale to 10-85% range (5% for S3 URL, 85% for upload, 15% for register)
            progress = 10 + Math.min(Math.round(progress * 0.75), 75);
            updateFileProgress(uploadId, {
              progress,
              source: cancelSource,
              status: progress >= 85 ? 'processing' : 'uploading',
            });
          },
          abortSignal,
        );

        // Step 3: Register file via /v2/file/ with file_path
        updateFileProgress(uploadId, { progress: 90, status: 'processing' });
        const registerResponse = await registerFileV2Api({ filePath: file_path });

        updateFileProgress(uploadId, { progress: 100, status: 'completed' });
        return registerResponse;
      } catch (error) {
        if (abortSignal.cancelled) throw new Error("Upload cancelled");
        if (axios.isCancel(error)) throw error;

        const errorMsg = getUploadErrorMessage(error);
        console.warn(`Upload attempt ${attempt}/${MAX_RETRIES} failed: ${errorMsg}`);

        if (axios.isAxiosError(error) && error.response?.status === 413) throw error;
        if (attempt === MAX_RETRIES) throw error;

        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
  };

  const removeFile = (uploadId: string) => {
    setFilesToUpload((prev) => prev.filter((item) => item.uploadId !== uploadId));
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const filesWithIds = acceptedFiles.map((file) => ({
        file,
        uploadId: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      }));

      setFilesToUpload((prev) => [
        ...prev,
        ...filesWithIds.map(({ file, uploadId }) => ({
          progress: 0,
          File: file,
          source: null,
          status: 'uploading' as const,
          uploadId,
        })),
      ]);

      const fileUploadBatch = filesWithIds.map(({ file, uploadId }) => {
        const cancelSource = axios.CancelToken.source();
        return uploadFileV2WithRetry(file, cancelSource, uploadId)
          .then((result) => ({ result, uploadId }));
      });

      setError(false);
      setSaving(true);

      const settledResults = await Promise.allSettled(fileUploadBatch);

      const successResults: { result: any; uploadId: string }[] = [];
      const failedUploadIds: string[] = [];
      const errorMessages: string[] = [];

      settledResults.forEach((settled) => {
        if (settled.status === 'fulfilled') {
          successResults.push(settled.value);
        } else {
          const errorMsg = getUploadErrorMessage(settled.reason);
          errorMessages.push(errorMsg);
          console.error("Upload failed after retries:", errorMsg, settled.reason);
          collectErrorLog({ title: 'upload-files-v2', message: errorMsg });
        }
      });

      // Mark successful uploads
      successResults.forEach(({ uploadId }) => {
        updateFileProgress(uploadId, { progress: 100, status: 'completed' });
      });

      // Mark failed uploads
      setFilesToUpload((prev) =>
        prev.map((item) => {
          if (item.status === 'uploading' || item.status === 'processing') {
            failedUploadIds.push(item.uploadId);
            return { ...item, status: 'error' as const };
          }
          return item;
        })
      );

      await new Promise(resolve => setTimeout(resolve, 500));
      setSaving(false);

      // Process successful results - same format as v1
      const data: any[] = successResults
        .map(({ result }) => {
          const da = result.data;
          if (da.result !== "success") {
            toast.error("Error uploading file");
          } else {
            return formatFileAsset(da.data.file);
          }
        })
        .filter((item) => item !== undefined);

      if (data.length > 0) {
        onSave([...data]);
      }

      setFilesToUpload((prev) => prev.filter((item) => item.status !== 'completed'));

      if (failedUploadIds.length > 0) {
        setError(true);
        const uniqueErrors = [...new Set(errorMessages)];
        const detail = uniqueErrors[0] || "Unknown error";
        toast.error(`${failedUploadIds.length} file(s) failed: ${detail}`);
      }
    },
    [onSave],
  );

  const { getRootProps, getInputProps } = useDropzone({ onDrop, multiple });

  return (
    <div>
      <div>
        <label
          {...getRootProps()}
          className="relative flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 py-6 hover:bg-gray-100"
        >
          <div className="text-center">
            <div className="mx-auto max-w-min rounded-md border p-2">
              <UploadCloudIcon size={20} />
            </div>
            <p className="mt-2 text-sm text-gray-600">
              <span className="font-semibold">Drag files</span>
            </p>
            <p className="text-xs text-gray-500">
              Click to upload images or videos &#40;files should be under 200 MB &#41;
            </p>
          </div>
        </label>
        <Input
          {...getInputProps()}
          id="dropzone-file-v2"
          accept="image/png, image/jpeg, video/mp4, video/mpeg"
          type="file"
          className="hidden"
        />
      </div>

      {filesToUpload.length > 0 && (
        <div>
          <ScrollArea className="h-40">
            <p className="text-muted-foreground my-2 mt-6 text-sm font-medium">Files to upload</p>
            <div className="space-y-2 pr-3">
              {filesToUpload.map((fileUploadProgress) => {
                const statusText = {
                  uploading: 'Uploading',
                  processing: 'Processing',
                  completed: 'Completed',
                  error: 'Failed',
                }[fileUploadProgress.status];

                const borderColor = fileUploadProgress.status === 'error'
                  ? 'border-red-300'
                  : fileUploadProgress.status === 'completed'
                    ? 'border-green-300'
                    : 'border-slate-100';

                return (
                  <div
                    key={fileUploadProgress.uploadId}
                    className={`group flex justify-between gap-2 overflow-hidden rounded-lg border ${borderColor} pr-2 hover:pr-0`}
                  >
                    <div className="flex flex-1 items-center p-2">
                      <div className="text-white">
                        {getFileIconAndColor(fileUploadProgress.File).icon}
                      </div>
                      <div className="ml-2 w-full space-y-1">
                        <div className="flex justify-between text-sm">
                          <p className="text-muted-foreground">
                            {fileUploadProgress.File.name.slice(0, 25)}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{statusText}</span>
                            <span className="text-xs font-medium">{fileUploadProgress.progress}%</span>
                          </div>
                        </div>
                        <Progress
                          value={fileUploadProgress.progress}
                          className={fileUploadProgress.status === 'error' ? 'bg-red-200' : getFileIconAndColor(fileUploadProgress.File).color}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (fileUploadProgress.source)
                          fileUploadProgress.source.cancel("Upload cancelled");
                        removeFile(fileUploadProgress.uploadId);
                      }}
                      className="hidden cursor-pointer items-center justify-center bg-red-500 px-2 text-white transition-all group-hover:flex"
                    >
                      <XIcon size={20} />
                    </button>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      )}

      {saving && <div className="flex items-center justify-center pt-5 gap-3">
        <Loader2Icon className="h-10 w-10 animate-spin" />
        Processing please wait...
      </div>}
      {error && (
        <div className="flex items-center justify-center pt-5 gap-3">
          <p className="text-red-500">Error uploading files</p>
        </div>
      )}
    </div>
  );
}
