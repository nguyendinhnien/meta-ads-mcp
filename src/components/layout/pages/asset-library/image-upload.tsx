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

import { formatFileAsset } from "@/lib/utils";
import { uploadFileApi } from "@/lib/api";

interface FileUploadProgress {
  progress: number;
  File: File;
  source: CancelTokenSource | null;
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
  ) => {
    const progress = Math.round((progressEvent.loaded / (progressEvent.total ?? 0)) * 100);

    if (progress === 100) {
      /* setUploadedFiles((prevUploadedFiles) => {
        return [...prevUploadedFiles, file];
      }); */

      setFilesToUpload((prevUploadProgress) => {
        return prevUploadProgress.filter((item) => item.File !== file);
      });

      return;
    }

    setFilesToUpload((prevUploadProgress) => {
      return prevUploadProgress.map((item) => {
        if (item.File.name === file.name) {
          return {
            ...item,
            progress,
            source: cancelSource,
          };
        } else {
          return item;
        }
      });
    });
  };

  const uploadFile = async (
    formData: FormData,
    onUploadProgress: (progressEvent: AxiosProgressEvent) => void,
    cancelSource: CancelTokenSource,
  ) => {
    return uploadFileApi({ formData, onUploadProgress, cancelToken: cancelSource.token });

    /* const url = "/1.0/saveFile";

    return axiosInstance.post(url, formData, {
      onUploadProgress,
      cancelToken: cancelSource.token,
    }); */
  };

  const removeFile = (name: string) => {
    setFilesToUpload((prevUploadProgress) => {
      return prevUploadProgress.filter((item) => item.File.name !== name);
    });

    setUploadedFiles((prevUploadedFiles) => {
      return prevUploadedFiles.filter((item) => item.fileName !== name);
    });

    // onSave(uploadedFiles.filter((item) => item.fileName !== name));
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setFilesToUpload((prevUploadProgress) => {
        return [
          ...prevUploadProgress,
          ...acceptedFiles.map((file) => {
            return {
              progress: 0,
              File: file,
              source: null,
            };
          }),
        ];
      });

      const fileUploadBatch = acceptedFiles.map((file) => {
        const formData = new FormData();
        formData.append("file", file);


        const cancelSource = axios.CancelToken.source();
        return uploadFile(
          formData,
          (progressEvent) => onUploadProgress(progressEvent, file, cancelSource),
          cancelSource,
        );
      });

      try {
        setError(false);
        setSaving(true);
        const results = await Promise.all(fileUploadBatch);
        setSaving(false);
        const data: any[] = results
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

        // setUploadedFiles((prevUploadedFiles) => [...prevUploadedFiles, ...data]);
        // onSave([...uploadedFiles, ...data]);
        onSave([...data]);
      } catch (error) {
        console.error("Error uploading files: ", error);
        // toast.error("Error uploading files");
        toast.error(
          (typeof error === "object" && error !== null && "response" in error && (error as any).response?.data?.message) ||
          (typeof error === "object" && error !== null && "message" in error && (error as any).message) ||
          "Error uploading files"
        );
        setSaving(false);
        setError(true);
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
                return (
                  <div
                    key={fileUploadProgress.File.lastModified}
                    className="group flex justify-between gap-2 overflow-hidden rounded-lg border border-slate-100 pr-2 hover:pr-0"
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
                          <span className="text-xs">{fileUploadProgress.progress}%</span>
                        </div>
                        <Progress
                          value={fileUploadProgress.progress}
                          className={getFileIconAndColor(fileUploadProgress.File).color}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (fileUploadProgress.source)
                          fileUploadProgress.source.cancel("Upload cancelled");
                        removeFile(fileUploadProgress.File.name);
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
