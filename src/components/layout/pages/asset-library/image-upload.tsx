"use client";

import { AudioWaveformIcon, FileIcon, FileImageIcon, FolderArchiveIcon, Loader2Icon, UploadCloudIcon, VideoIcon, XIcon } from "lucide-react";
import axios, { AxiosProgressEvent, CancelTokenSource } from "axios";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { FileAssetConfig } from "@/lib/types";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
// import { formatFileAsset } from "@/lib/utils";
import { toast } from "sonner";

import { collectErrorLog, formatFileAsset } from "@/lib/utils";
import { uploadFileApi } from "@/lib/api";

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

const ImageColor = {
  bgColor: "bg-purple-600",
  fillColor: "fill-purple-600",
};

const PdfColor = {
  bgColor: "bg-blue-400",
  fillColor: "fill-blue-400",
};

const AudioColor = {
  bgColor: "bg-yellow-400",
  fillColor: "fill-yellow-400",
};

const VideoColor = {
  bgColor: "bg-green-400",
  fillColor: "fill-green-400",
};

const OtherColor = {
  bgColor: "bg-gray-400",
  fillColor: "fill-gray-400",
};

interface ImageUploadProps {
  workspaceCode: string;
  filesExist: FileAssetConfig[];
  multiple?: boolean;
  onSave: (files: FileAssetConfig[]) => void;
}

export default function ImageUpload({ filesExist, onSave, multiple = true }: ImageUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<FileAssetConfig[]>(filesExist);
  const [filesToUpload, setFilesToUpload] = useState<FileUploadProgress[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);

  const getFileIconAndColor = (file: FileAssetConfig | File) => {
    const fileType = "fileType" in file ? file.fileType : file.type;
    if (fileType.includes(FileTypes.Image)) {
      return {
        icon: <FileImageIcon size={40} className={ImageColor.fillColor} />,
        color: ImageColor.bgColor,
      };
    }

    if (fileType.includes(FileTypes.Pdf)) {
      return {
        icon: <FileIcon size={40} className={PdfColor.fillColor} />,
        color: PdfColor.bgColor,
      };
    }

    if (fileType.includes(FileTypes.Audio)) {
      return {
        icon: <AudioWaveformIcon size={40} className={AudioColor.fillColor} />,
        color: AudioColor.bgColor,
      };
    }

    if (fileType.includes(FileTypes.Video)) {
      return {
        icon: <VideoIcon size={40} className={VideoColor.fillColor} />,
        color: VideoColor.bgColor,
      };
    }

    return {
      icon: <FolderArchiveIcon size={40} className={OtherColor.fillColor} />,
      color: OtherColor.bgColor,
    };
  };

  // feel free to mode all these functions to separate utils
  // here is just for simplicity
  const onUploadProgress = (
    progressEvent: AxiosProgressEvent,
    file: File,
    cancelSource: CancelTokenSource,
    uploadId: string,
  ) => {
    // Validate progressEvent.total to avoid NaN calculation
    const total = progressEvent.total;
    let progress: number;

    if (!total || total === 0) {
      // Fallback: Use simulated progress when total is unavailable
      // Cap at 90% to indicate upload in progress but not complete
      progress = Math.min(
        Math.round((progressEvent.loaded / (1024 * 1024)) * 10), // Approximate based on loaded bytes
        90
      );
    } else {
      // Normal calculation with validated total
      progress = Math.round((progressEvent.loaded / total) * 100);
      // Cap at 95% to distinguish "bytes sent" from "server processed"
      progress = Math.min(progress, 95);
    }

    setFilesToUpload((prevUploadProgress) => {
      return prevUploadProgress.map((item) => {
        if (item.uploadId === uploadId) {
          return {
            ...item,
            progress,
            source: cancelSource,
            status: progress >= 95 ? 'processing' : 'uploading',
          };
        } else {
          return item;
        }
      });
    });
  };

  const MAX_RETRIES = 3;
  const RETRY_DELAY_MS = 2000;

  // Build a readable error message from axios error
  const getUploadErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const serverMessage = error.response?.data?.message || error.response?.data?.error;
      const statusText = error.response?.statusText;

      if (status === 502 || status === 504) {
        return `Server gateway error (${status}). File may be too large or server timed out.`;
      }
      if (status === 413) {
        return "File too large - server rejected the upload.";
      }
      if (serverMessage) {
        return `Server error ${status}: ${serverMessage}`;
      }
      if (status) {
        return `Upload failed with HTTP ${status} ${statusText || ""}`.trim();
      }
      if (error.code === "ERR_NETWORK") {
        return "Network error - connection lost during upload.";
      }
      return error.message || "Unknown upload error";
    }
    if (error instanceof Error) return error.message;
    return "Unknown upload error";
  };

  const uploadFileWithRetry = async (
    formData: FormData,
    onUploadProgress: (progressEvent: AxiosProgressEvent) => void,
    cancelSource: CancelTokenSource,
  ) => {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        return await uploadFileApi({ formData, onUploadProgress, cancelToken: cancelSource.token });
      } catch (error) {
        // Don't retry if user cancelled
        if (axios.isCancel(error)) throw error;

        const errorMsg = getUploadErrorMessage(error);
        console.warn(`Upload attempt ${attempt}/${MAX_RETRIES} failed: ${errorMsg}`);

        // Don't retry 413 (file too large) - it will always fail
        if (axios.isAxiosError(error) && error.response?.status === 413) throw error;

        if (attempt === MAX_RETRIES) throw error;

        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
  };

  const removeFile = (uploadId: string) => {
    setFilesToUpload((prevUploadProgress) => {
      return prevUploadProgress.filter((item) => item.uploadId !== uploadId);
    });
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      // Create unique uploadId for each file (file name + timestamp + random)
      const filesWithIds = acceptedFiles.map((file) => ({
        file,
        uploadId: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      }));

      setFilesToUpload((prevUploadProgress) => {
        return [
          ...prevUploadProgress,
          ...filesWithIds.map(({ file, uploadId }) => {
            return {
              progress: 0,
              File: file,
              source: null,
              status: 'uploading' as const,
              uploadId,
            };
          }),
        ];
      });

      const fileUploadBatch = filesWithIds.map(({ file, uploadId }) => {
        const formData = new FormData();
        formData.append("file", file);

        const cancelSource = axios.CancelToken.source();
        return uploadFileWithRetry(
          formData,
          (progressEvent) => onUploadProgress(progressEvent, file, cancelSource, uploadId),
          cancelSource,
        ).then((result) => ({ result, uploadId }));
      });

      setError(false);
      setSaving(true);

      // Use allSettled so successful uploads are not lost when others fail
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
          collectErrorLog({
            title: 'upload-files',
            message: errorMsg,
          });
        }
      });

      // Mark successful uploads as completed
      successResults.forEach(({ uploadId }) => {
        setFilesToUpload((prev) =>
          prev.map((item) =>
            item.uploadId === uploadId
              ? { ...item, progress: 100, status: 'completed' as const }
              : item
          )
        );
      });

      // Mark failed uploads as error
      setFilesToUpload((prev) =>
        prev.map((item) => {
          if (item.status === 'uploading' || item.status === 'processing') {
            failedUploadIds.push(item.uploadId);
            return { ...item, status: 'error' as const };
          }
          return item;
        })
      );

      // Small delay to show 100% before removing from UI
      await new Promise(resolve => setTimeout(resolve, 500));

      setSaving(false);

      // Process successful results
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

      // Remove completed files from progress list
      setFilesToUpload((prev) => prev.filter((item) => item.status !== 'completed'));

      // Show error toast with specific reason
      if (failedUploadIds.length > 0) {
        setError(true);
        // Show the first unique error message for clarity
        const uniqueErrors = [...new Set(errorMessages)];
        const detail = uniqueErrors[0] || "Unknown error";
        toast.error(`${failedUploadIds.length} file(s) failed: ${detail}`);
      }
    },
    [onSave],
  );

  const { getRootProps, getInputProps } = useDropzone({ onDrop, multiple });

  /* useEffect(() => {
    if (filesExist != uploadedFiles) {
      onSave(uploadedFiles);
    }
  }, [uploadedFiles]); */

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
          id="dropzone-file"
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

      {/* Show uploaded files */}

      {false && uploadedFiles.length > 0 && (
        <div>
          <p className="text-muted-foreground my-2 mt-6 text-sm font-medium">Uploaded Files</p>
          <div className="space-y-2 pr-3">
            {uploadedFiles.map((file, k) => {
              return (
                <div
                  key={`file-${k}`}
                  className="group flex justify-between gap-2 overflow-hidden rounded-lg border border-slate-100 pr-2 transition-all hover:border-slate-300 hover:pr-0"
                >
                  <div className="flex flex-1 items-center p-2">
                    <div className="text-white">{getFileIconAndColor(file).icon}</div>
                    <div className="ml-2 w-full space-y-1">
                      <div className="flex justify-between text-sm">
                        <p className="text-muted-foreground">{file.fileName.slice(0, 25)}</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(file.fileName)}
                    className="hidden items-center justify-center bg-red-500 px-2 text-white transition-all group-hover:flex"
                  >
                    <XIcon size={20} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
