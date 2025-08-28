"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { UploadIcon, XIcon, CheckIcon, AlertCircleIcon, RefreshCwIcon, PlayIcon } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";
import { useApiAsset } from "@/lib/hooks/use-api-asset";

interface DialogVideoUploaderProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpload: (data: any) => void;
}

interface UploadProgress {
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'completed' | 'error';
    error?: string;
}

// Validation constants for videos
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const VALID_VIDEO_TYPES = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm'];
const MIN_DURATION = 1; // 1 second
const MAX_DURATION = 60; // 60 seconds

export const DialogVideoUploader: React.FC<DialogVideoUploaderProps> = ({
    open,
    onOpenChange,
    onUpload
}) => {
    const searchParams = useSearchParams();
    const adAccountId = searchParams.get("adAccountId") ?? "";
    const workspaceCode = searchParams.get("workspaceCode") ?? "";
    
    const [files, setFiles] = useState<File[]>([]);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    const { uploadGGVideo } = useApiAsset();

    // Validate video file
    const validateVideo = (file: File): Promise<{ isValid: boolean; error?: string }> => {
        return new Promise((resolve) => {
            // Check file type
            if (!VALID_VIDEO_TYPES.includes(file.type)) {
                resolve({
                    isValid: false,
                    error: `Invalid video format. Supported formats: MP4, AVI, MOV, WMV, FLV, WebM`
                });
                return;
            }

            // Check file size
            if (file.size > MAX_FILE_SIZE) {
                const maxSizeMB = MAX_FILE_SIZE / (1024 * 1024);
                resolve({
                    isValid: false,
                    error: `File size must be less than ${maxSizeMB}MB. Current: ${(file.size / (1024 * 1024)).toFixed(2)}MB`
                });
                return;
            }

            // Check video duration
            const video = document.createElement('video');
            const url = URL.createObjectURL(file);

            video.onloadedmetadata = () => {
                URL.revokeObjectURL(url);
                const duration = video.duration;

                if (duration < MIN_DURATION || duration > MAX_DURATION) {
                    resolve({
                        isValid: false,
                        error: `Video duration must be between ${MIN_DURATION} and ${MAX_DURATION} seconds. Current: ${duration.toFixed(2)}s`
                    });
                    return;
                }

                resolve({ isValid: true });
            };

            video.onerror = () => {
                URL.revokeObjectURL(url);
                resolve({
                    isValid: false,
                    error: "Failed to load video for validation"
                });
            };

            video.src = url;
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFiles = Array.from(e.target.files || []);

        // Validate each file
        for (const file of newFiles) {
            const validation = await validateVideo(file);

            if (!validation.isValid) {
                toast.error(`${file.name}: ${validation.error}`);
                continue; // Skip invalid files
            }
        }

        // Only add valid files
        const validFiles: File[] = [];
        for (const file of newFiles) {
            const validation = await validateVideo(file);
            if (validation.isValid) {
                validFiles.push(file);
            }
        }

        if (validFiles.length > 0) {
            setFiles(prev => [...prev, ...validFiles]);

            // Initialize progress for valid files
            const newProgress: UploadProgress[] = validFiles.map(file => ({
                file,
                progress: 0,
                status: 'pending'
            }));
            setUploadProgress(prev => [...prev, ...newProgress]);
        }

        // Reset input value to allow selecting the same file again
        e.target.value = '';
    };

    const retryUpload = async (index: number) => {
        const file = files[index];
        if (!file) return;

        // Reset progress for retry
        setUploadProgress(prev => prev.map((item, i) =>
            i === index ? { ...item, progress: 0, status: 'pending', error: undefined } : item
        ));

        try {
            await uploadVideoToAPI(file, index);
        } catch (error) {
            console.error("Retry upload failed:", error);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
        setUploadProgress(prev => prev.filter((_, i) => i !== index));
    };

    const uploadVideoToAPI = async (file: File, index: number): Promise<void> => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            throw new Error("Missing workspace code or ad account ID");
        }

        try {
            // Update status to uploading
            setUploadProgress(prev => prev.map((item, i) => 
                i === index ? { ...item, status: 'uploading', progress: 0 } : item
            ));

            // Simulate progress updates
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => prev.map((item, i) => 
                    i === index ? { ...item, progress: Math.min(item.progress + 10, 90) } : item
                ));
            }, 200);

            const result = await uploadGGVideo(workspaceCode, adAccountId, file);
            
            clearInterval(progressInterval);

            if (result.result === "success") {
                // Update status to completed
                setUploadProgress(prev => prev.map((item, i) => 
                    i === index ? { ...item, status: 'completed', progress: 100 } : item
                ));
            } else {
                throw new Error(result.message || "Upload failed");
            }

        } catch (error) {
            // Update status to error
            setUploadProgress(prev => prev.map((item, i) => 
                i === index ? { 
                    ...item, 
                    status: 'error', 
                    error: error instanceof Error ? error.message : 'Upload failed' 
                } : item
            ));
            throw error;
        }
    };

    const handleSubmit = async () => {
        if (files.length === 0) {
            toast.error("Please select at least one video file");
            return;
        }

        setIsUploading(true);
        
        try {
            // Upload files one by one
            for (let i = 0; i < files.length; i++) {
                await uploadVideoToAPI(files[i], i);
            }
            
            toast.success("All videos uploaded successfully!");
            
            // Reset form first
            setFiles([]);
            setUploadProgress([]);
            
            // Close dialog immediately after successful upload
            onOpenChange(false);
            
            // Call onUpload callback to refresh video list in parent component
            // This should be called after dialog is closed
            setTimeout(() => {
                onUpload({ files });
            }, 100);
            
        } catch (error) {
            toast.error("Some videos failed to upload");
        } finally {
            setIsUploading(false);
        }
    };

    const handleClose = () => {
        setFiles([]);
        setUploadProgress([]);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Upload Videos</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                    <div>
                        <Label>Video Files</Label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <div className="flex items-center justify-center">
                                <PlayIcon className="mx-auto h-12 w-12 text-gray-400" />
                            </div>
                            <div className="mt-4">
                                <input
                                    type="file"
                                    multiple
                                    accept="video/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="video-upload"
                                />
                                <Label htmlFor="video-upload" className="cursor-pointer">
                                    <span className="text-sm font-medium text-blue-600 hover:text-blue-500">
                                        Click to upload
                                    </span>
                                    <span className="text-sm text-gray-500"> or drag and drop</span>
                                </Label>
                                <p className="text-xs text-gray-500 mt-1">
                                    Videos up to 100MB (MP4, AVI, MOV, WMV, FLV, WebM)
                                </p>
                                <p className="text-xs text-gray-500">
                                    Duration: 1-60 seconds
                                </p>
                                <p className="text-xs text-gray-500">
                                    Will be uploaded to YouTube Assets
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    {/* File List with Progress */}
                    {files.length > 0 && (
                        <div className="space-y-3">
                            <Label>Selected Videos ({files.length})</Label>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {files.map((file, index) => {
                                    const progress = uploadProgress[index];
                                    return (
                                        <div key={index} className="p-3 bg-gray-50 rounded border">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center space-x-2 flex-1">
                                                    <PlayIcon className="h-4 w-4 text-gray-500" />
                                                    <span className="text-sm font-medium truncate">{file.name}</span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    {progress?.status === 'completed' && (
                                                        <CheckIcon className="h-4 w-4 text-green-500" />
                                                    )}
                                                    {progress?.status === 'error' && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => retryUpload(index)}
                                                            disabled={isUploading}
                                                            className="ml-2"
                                                        >
                                                            <RefreshCwIcon className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeFile(index)}
                                                        disabled={isUploading}
                                                        className="ml-2"
                                                    >
                                                        <XIcon className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                            
                                            {/* Progress Bar - Always visible */}
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-xs text-gray-500">
                                                    <span>
                                                        {progress.status === 'pending' && 'Pending'}
                                                        {progress.status === 'uploading' && 'Uploading...'}
                                                        {progress.status === 'completed' && 'Completed'}
                                                        {progress.status === 'error' && 'Error'}
                                                    </span>
                                                    {progress.status === 'uploading' && (
                                                        <span>{Math.round(progress.progress)}%</span>
                                                    )}
                                                </div>
                                                <Progress value={progress.progress} className="h-2" />
                                                {progress.status === 'error' && progress.error && (
                                                    <p className="text-xs text-red-500">{progress.error}</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
                
                <DialogFooter>
                    <Button variant="outline" onClick={handleClose} disabled={isUploading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={isUploading || files.length === 0}>
                        {isUploading ? 'Uploading...' : 'Upload to YouTube Assets'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 