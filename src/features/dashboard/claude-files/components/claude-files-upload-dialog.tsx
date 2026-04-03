"use client";

import { useEffect, useState } from "react";
import { Loader2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClaudeFileUpload } from "../hooks/use-claude-file-upload";

type UploadMode = "file" | "zip";

type ClaudeFilesUploadDialogProps = {
  mode: UploadMode | null; // null = closed
  defaultPath?: string;
  onClose: () => void;
  onSuccess: () => void;
};

export function ClaudeFilesUploadDialog({
  mode,
  defaultPath = "",
  onClose,
  onSuccess,
}: ClaudeFilesUploadDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPath, setUploadPath] = useState("");
  const { uploadFile, uploadZip, isUploading } = useClaudeFileUpload();

  const isOpen = mode !== null;
  const isZip = mode === "zip";

  // Sync default path when dialog opens
  useEffect(() => {
    if (isOpen) {
      setUploadPath(defaultPath);
    }
  }, [isOpen, defaultPath]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(e.target.files?.[0] ?? null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    const trimmed = uploadPath.trim().replace(/\/+$/, "");
    const ok = isZip
      ? await uploadZip(selectedFile)
      : await uploadFile(selectedFile, trimmed || undefined);
    if (ok) {
      toast.success(
        isZip
          ? "Archive extracted successfully."
          : "File uploaded successfully.",
      );
      setSelectedFile(null);
      setUploadPath("");
      onClose();
      onSuccess();
    } else {
      toast.error("Upload failed. Please try again.");
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedFile(null);
      setUploadPath("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isZip ? "Upload Archive" : "Upload File"}
          </DialogTitle>
          <DialogDescription>
            {isZip
              ? "Select an archive file (.zip, .7z, .tar.gz, .tgz, .tar.bz2, .tar.xz). All contents will be extracted into the skills directory."
              : "Select any file to upload to the claude files directory."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2">
          {!isZip && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="upload-path" className="text-xs">
                Destination folder
              </Label>
              <Input
                id="upload-path"
                value={uploadPath}
                onChange={(e) => setUploadPath(e.target.value)}
                placeholder="/ (root)"
                className="h-8 text-sm"
              />
              <p className="text-[10px] text-muted-foreground">
                Leave empty to upload to root directory.
              </p>
            </div>
          )}
          <input
            type="file"
            accept={isZip ? ".zip,.7z,.tar.gz,.tgz,.tar.bz2,.tar.xz" : undefined}
            onChange={handleFileChange}
            className="text-sm text-muted-foreground file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-primary file:text-primary-foreground cursor-pointer"
          />
          {selectedFile && (
            <p className="text-xs text-muted-foreground">
              Selected:{" "}
              <span className="font-medium">{selectedFile.name}</span> (
              {Math.round(selectedFile.size / 1024)} KB)
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleUpload}
            disabled={!selectedFile || isUploading}
          >
            {isUploading ? (
              <Loader2Icon className="size-3 mr-1 animate-spin" />
            ) : (
              <UploadIcon className="size-3 mr-1" />
            )}
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
