/* eslint-disable @next/next/no-img-element */
import React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileAssetConfig } from "@/lib/types";
import { ImageUpIcon } from "lucide-react";
import ImageUpload from "./image-upload";
// import ImageUpload2 from "./image-upload";
import { Fancybox } from "@fancyapps/ui";
import { cn } from "@/lib/utils";

Fancybox.bind('[data-fancybox="gallery"]', {
  // Your custom options
});

interface UploadSectionProps {
  workspaceCode: string;
  filesExist: FileAssetConfig[];
  onSave: (files: any) => void;
  multiple?: boolean;
  disabled?: boolean;
}

export default function UploadSection({
  workspaceCode,
  filesExist,
  onSave,
  multiple = true,
  disabled = false,
}: UploadSectionProps) {
  const [files, setFiles] = React.useState<FileAssetConfig[]>(filesExist);

  const [open, setOpen] = React.useState(false);

  const handleSave = (files: FileAssetConfig[]) => {
    setFiles(files);

    /* files.forEach((file) => {
      onSave(file);
    }); */
    onSave(files);

    // if (multiple == false && files.length > 0) {
    setOpen(false);
    // }
  };

  return (
    <div className="w-fullX mr-2 flex flex-col items-end">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild data-state="closed">
          <Button disabled={disabled} className="rounded-full shadow" variant="outline">
            <ImageUpIcon className="me-2" /> Upload
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-center">Upload Files</DialogTitle>
            <DialogDescription className="text-center">Choose images or videos</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <ImageUpload
              workspaceCode={workspaceCode}
              filesExist={files}
              onSave={handleSave}
              multiple={multiple}
            />

          </div>
        </DialogContent>
      </Dialog>
      {/* Show image */}
      {false && files.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className={cn("oms-images-container", files.length == 1 ? "none-overlay" : "")}>
            <div className="flex w-full gap-2 overflow-auto">
              {files.map((file, index) => (
                <a
                  className="shrink-0"
                  key={"img-" + index}
                  href={file.filePathFull}
                  data-fancybox="gallery"
                  data-fancybox-index={index}
                >
                  <img
                    src={file.filePathFull}
                    alt={file.fileName}
                    className="h-20 w-20 rounded-md object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
          {/* <Button
            className="rounded-full shadow"
            onClick={() => setFiles([])}
            variant="outline"
          >
            Clear
          </Button> */}
        </div>
      )}
    </div>
  );
}
