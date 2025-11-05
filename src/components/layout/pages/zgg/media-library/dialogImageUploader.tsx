"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { UploadIcon, XIcon, CheckIcon, RefreshCwIcon, PlusIcon, EditIcon, AlertTriangleIcon, CropIcon } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";
import { GameConfig } from "@/lib/types";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { ImageEditor } from "./imageEditor";

interface DialogImageUploaderProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpload: (data: any) => void;
}

interface UploadProgress {
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'completed' | 'error';
    error?: string;
    isValidRatio?: boolean;
    aspectRatio?: number;
}

// Validation constants
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const VALID_RATIOS = [
    { width: 1.91, height: 1, name: "1.91:1", minWidth: 600, minHeight: 314 },
    { width: 1, height: 1, name: "1:1", minWidth: 200, minHeight: 200 },
    { width: 4, height: 5, name: "4:5", minWidth: 320, minHeight: 400 }
];

export const DialogImageUploader: React.FC<DialogImageUploaderProps> = ({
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
    const [selectedGame, setSelectedGame] = useState<string>("");
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState<string>("");
    const [showImageEditor, setShowImageEditor] = useState(false);
    const [selectedFileForEdit, setSelectedFileForEdit] = useState<File | null>(null);
    const [selectedFileIndex, setSelectedFileIndex] = useState<number>(-1);

    const { uploadGGImage } = useApiGGAsset();
    const { keys } = useKeys();

    // Filter games available in workspace
    const availableGames = useMemo(() => {
        if (!keys.games || !keys.workspace?.manageGames) {
            return [];
        }
        return keys.games.filter((game: GameConfig) =>
            keys.workspace?.manageGames.includes(game.appNameID)
        );
    }, [keys.games, keys.workspace?.manageGames]);

    // Tag management functions
    const addTag = () => {
        const trimmedTag = tagInput.trim();
        if (!trimmedTag) return;

        if (tags.length >= 20) {
            toast.error("Maximum 20 tags allowed");
            return;
        }

        if (tags.includes(trimmedTag)) {
            toast.error("Tag already exists");
            return;
        }

        setTags(prev => [...prev, trimmedTag]);
        setTagInput("");
    };

    const removeTag = (tagToRemove: string) => {
        setTags(prev => prev.filter(tag => tag !== tagToRemove));
    };

    const handleTagInputKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTag();
        }
    };

    // Validate image dimensions and aspect ratio
    const validateImage = (file: File): Promise<{ isValid: boolean; error?: string; isValidRatio?: boolean; aspectRatio?: number }> => {
        return new Promise((resolve) => {
            // Check file size first
            if (file.size > MAX_FILE_SIZE) {
                resolve({
                    isValid: false,
                    error: `File size must be less than 5MB (current: ${(file.size / (1024 * 1024)).toFixed(2)}MB)`,
                    isValidRatio: false,
                    aspectRatio: 0
                });
                return;
            }

            const img = new Image();
            const url = URL.createObjectURL(file);

            img.onload = () => {
                URL.revokeObjectURL(url);

                const { width, height } = img;
                const aspectRatio = width / height;
                console.log('Validating image:', file.name, 'width:', width, 'height:', height, 'aspectRatio:', aspectRatio);

                // Find matching ratio and check minimum dimensions
                let matchedRatio = null;
                let isValidRatio = false;

                for (const ratio of VALID_RATIOS) {
                    const targetRatio = ratio.width / ratio.height;
                    const tolerance = 0.01; // Allow small tolerance for rounding errors
                    const difference = Math.abs(aspectRatio - targetRatio);
                    const ratioMatches = difference <= tolerance;

                    console.log(`Checking ratio ${ratio.name}: target=${targetRatio}, difference=${difference.toFixed(4)}, matches=${ratioMatches}`);

                    if (ratioMatches) {
                        matchedRatio = ratio;
                        isValidRatio = true;

                        // Check minimum dimensions for this specific ratio
                        if (width < ratio.minWidth || height < ratio.minHeight) {
                            console.log(`Image dimensions too small for ${ratio.name}:`, file.name, 'width:', width, 'height:', height, 'required:', ratio.minWidth, 'x', ratio.minHeight);
                            resolve({
                                isValid: false,
                                error: `Image dimensions for ${ratio.name} ratio must be at least ${ratio.minWidth}x${ratio.minHeight} pixels (current: ${width}x${height})`,
                                isValidRatio: false,
                                aspectRatio: aspectRatio
                            });
                            return;
                        }
                        break;
                    }
                }

                if (!isValidRatio) {
                    resolve({
                        isValid: false,
                        error: `Image aspect ratio is invalid. Supported ratios: 1.91:1 (min 600x314), 1:1 (min 200x200), 4:5 (min 320x400)`,
                        isValidRatio: false,
                        aspectRatio: aspectRatio
                    });
                    return;
                }

                console.log('Final isValidRatio:', isValidRatio, 'matchedRatio:', matchedRatio?.name);
                resolve({
                    isValid: true,
                    isValidRatio,
                    aspectRatio
                });
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                console.log('Image loading failed:', file.name);
                resolve({
                    isValid: false,
                    error: "Failed to load image for validation",
                    isValidRatio: false,
                    aspectRatio: 0
                });
            };

            img.src = url;
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFiles = Array.from(e.target.files || []);

        // Validate each file
        // for (const file of newFiles) {
        //     const validation = await validateImage(file);

        //     if (!validation.isValid) {
        //         toast.error(`${file.name}: ${validation.error}`);
        //         continue; // Skip invalid files
        //     }
        // }

        // Add all files and validate them
        if (newFiles.length > 0) {
            // Initialize progress for all files with validation
            const newProgress: UploadProgress[] = [];
            for (const file of newFiles) {
                const validation = await validateImage(file);
                newProgress.push({
                    file,
                    progress: 0,
                    status: 'pending',
                    isValidRatio: validation.isValidRatio,
                    aspectRatio: validation.aspectRatio,
                    error: validation.error
                });
            }

            // Update both files and progress together
            setFiles(prev => [...prev, ...newFiles]);
            setUploadProgress(prev => [...prev, ...newProgress]);
        }

        // Reset input value to allow selecting the same file again
        e.target.value = '';
    };

    const retryUpload = async (retryIndex: number) => {
        const file = files[retryIndex];
        if (!file) return;

        // Reset progress for retry
        setUploadProgress(prev => prev.map((item, i) =>
            i === retryIndex ? { ...item, progress: 0, status: 'pending', error: undefined } : item
        ));

        try {
            await uploadImageToAPI(file, retryIndex);
        } catch (error) {
            console.error("Retry upload failed:", error);
        }
    };

    const removeFile = (indexToRemove: number) => {
        setFiles(prev => {
            const newFiles = prev.filter((_, i) => i !== indexToRemove);
            return newFiles;
        });
        setUploadProgress(prev => {
            const newProgress = prev.filter((_, i) => i !== indexToRemove);
            return newProgress;
        });
    };

    const openImageEditor = (file: File, index: number) => {
        setSelectedFileForEdit(file);
        setSelectedFileIndex(index);
        setShowImageEditor(true);
    };

    const handleCropComplete = async (croppedFiles: File[]) => {
        if (croppedFiles.length === 0) return;

        if (selectedFileIndex >= 0) {
            // Remove the original file that was being edited
            setFiles(prev => prev.filter((_, index) => index !== selectedFileIndex));
            setUploadProgress(prev => prev.filter((_, index) => index !== selectedFileIndex));

            // Add all cropped files
            const newFiles: File[] = [];
            const newProgress: UploadProgress[] = [];

            for (const croppedFile of croppedFiles) {
                // Re-validate each cropped file
                console.log('Re-validating cropped file:', croppedFile.name);
                const validation = await validateImage(croppedFile);

                newFiles.push(croppedFile);
                newProgress.push({
                    file: croppedFile,
                    status: 'pending',
                    progress: 0,
                    isValidRatio: validation.isValidRatio,
                    aspectRatio: validation.aspectRatio,
                    error: validation.error,
                });
            }

            // Add new files to the list
            setFiles(prev => [...prev, ...newFiles]);
            setUploadProgress(prev => [...prev, ...newProgress]);

            // Show success message
            const validCount = newProgress.filter(p => p.isValidRatio).length;
            if (validCount === croppedFiles.length) {
                toast.success(`Successfully cropped ${croppedFiles.length} image(s)! All aspect ratios are valid.`);
            } else {
                toast.warning(`Cropped ${croppedFiles.length} image(s), but ${croppedFiles.length - validCount} still have invalid aspect ratios.`);
            }
        } else {
            // If no file was selected for editing, just add all cropped files
            const newFiles: File[] = [];
            const newProgress: UploadProgress[] = [];

            for (const croppedFile of croppedFiles) {
                const validation = await validateImage(croppedFile);

                newFiles.push(croppedFile);
                newProgress.push({
                    file: croppedFile,
                    status: 'pending',
                    progress: 0,
                    isValidRatio: validation.isValidRatio,
                    aspectRatio: validation.aspectRatio,
                    error: validation.error,
                });
            }

            setFiles(prev => [...prev, ...newFiles]);
            setUploadProgress(prev => [...prev, ...newProgress]);

            toast.success(`Successfully cropped ${croppedFiles.length} image(s)!`);
        }

        setShowImageEditor(false);
        setSelectedFileForEdit(null);
        setSelectedFileIndex(-1);
    };

    const uploadImageToAPI = async (file: File, uploadIndex: number): Promise<void> => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            throw new Error("Missing workspace code or ad account ID");
        }

        try {
            // Update status to uploading
            setUploadProgress(prev => prev.map((item, i) =>
                i === uploadIndex ? { ...item, status: 'uploading', progress: 0 } : item
            ));

            // Simulate progress updates
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => prev.map((item, i) =>
                    i === uploadIndex ? { ...item, progress: Math.min(item.progress + 10, 90) } : item
                ));
            }, 200);

            const result = await uploadGGImage(workspaceCode, adAccountId, selectedGame, tags, file);

            clearInterval(progressInterval);

            if (result.result === "success") {
                // Update status to completed
                setUploadProgress(prev => prev.map((item, i) =>
                    i === uploadIndex ? { ...item, status: 'completed', progress: 100 } : item
                ));
            } else {
                throw new Error((result.message + (result.data ? (": " + JSON.stringify(result.data)) : "")) || "Upload failed");
            }

        } catch (error) {
            // Update status to error
            setUploadProgress(prev => prev.map((item, i) =>
                i === uploadIndex ? {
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
            toast.error("Please select at least one file");
            return;
        }

        if (!selectedGame) {
            toast.error("Please select a game");
            return;
        }

        // Check if any files have invalid aspect ratio
        const invalidRatioFiles = uploadProgress.filter(progress =>
            progress.isValidRatio === false
        );

        if (invalidRatioFiles.length > 0) {
            toast.error(`${invalidRatioFiles.length} image(s) have invalid aspect ratio or dimensions. Please crop them to valid ratios with minimum dimensions: 1.91:1 (600x314), 1:1 (200x200), 4:5 (320x400).`);
            return;
        }

        setIsUploading(true);

        try {
            // Upload files one by one
            for (let i = 0; i < files.length; i++) {
                await uploadImageToAPI(files[i], i);
            }

            toast.success("All images uploaded successfully!");
            onUpload({ files, selectedGame, tags });

            // Reset form
            setFiles([]);
            setUploadProgress([]);
            setSelectedGame("");
            setTags([]);
            setTagInput("");
            onOpenChange(false);

        } catch (error) {
            toast.error("Some images failed to upload");
        } finally {
            setIsUploading(false);
        }
    };

    const handleClose = () => {
        setFiles([]);
        setUploadProgress([]);
        setSelectedGame("");
        setTags([]);
        setTagInput("");
        setShowImageEditor(false);
        setSelectedFileForEdit(null);
        setSelectedFileIndex(-1);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-w-[95vw] w-full">
                <DialogHeader>
                    <DialogTitle>Upload Images</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Game Selection */}
                    <div>
                        <Label htmlFor="game-select">Game</Label>
                        <Select value={selectedGame} onValueChange={setSelectedGame}>
                            <SelectTrigger id="game-select">
                                <SelectValue placeholder="Select game" />
                            </SelectTrigger>
                            <SelectContent>
                                {availableGames.map((game) => (
                                    <SelectItem key={game.appNameID} value={game.appNameID}>
                                        {game.appName} #{game.appNameID}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Tags Input */}
                    <div>
                        <Label htmlFor="tag-input">Tags ({tags.length}/20)</Label>
                        <div className="flex gap-2">
                            <Input
                                id="tag-input"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyPress={handleTagInputKeyPress}
                                placeholder="Enter tag and press Enter"
                                disabled={tags.length >= 20}
                            />
                            <Button
                                type="button"
                                onClick={addTag}
                                disabled={!tagInput.trim() || tags.length >= 20}
                                size="sm"
                            >
                                <PlusIcon className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Display Tags */}
                        {tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {tags.map((tag, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm"
                                    >
                                        <span>{tag}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeTag(tag)}
                                            className="hover:bg-blue-200 rounded-full p-0.5"
                                        >
                                            <XIcon className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <Label>Files</Label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
                            <div className="mt-4">
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                />
                                <Label htmlFor="file-upload" className="cursor-pointer">
                                    <span className="text-sm font-medium text-blue-600 hover:text-blue-500">
                                        Click to upload
                                    </span>
                                    <span className="text-sm text-gray-500"> or drag and drop</span>
                                </Label>
                                <p className="text-xs text-gray-500 mt-1">
                                    Images up to 5MB (JPG, PNG, GIF)
                                </p>
                                <p className="text-xs text-gray-500">
                                    Supported ratios with minimum dimensions:
                                </p>
                                <p className="text-xs text-gray-500">
                                    • 1.91:1 (min 600x314) • 1:1 (min 200x200) • 4:5 (min 320x400)
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* File List with Progress */}
                    {files.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label>Selected Files ({files.length})</Label>
                                {uploadProgress.some(p => p.isValidRatio === false) && (
                                    <div className="flex items-center space-x-1 text-amber-600 text-sm">
                                        <AlertTriangleIcon className="h-4 w-4" />
                                        <span>Some images need cropping</span>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {files.map((file, index) => {
                                    const progress = uploadProgress[index];
                                    if (!progress) return null; // Skip if progress not available

                                    return (
                                        <div key={index} className="p-4 bg-gray-50 rounded border">
                                            {/* File name row */}
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex-1 min-w-0 pr-3">
                                                    <span className="text-sm font-medium truncate block" title={file.name}>
                                                        {file.name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-1 flex-shrink-0">
                                                    {progress.status === 'completed' && (
                                                        <CheckIcon className="h-4 w-4 text-green-500" />
                                                    )}
                                                    {progress.status === 'error' && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => retryUpload(index)}
                                                            disabled={isUploading}
                                                            className="h-7 w-7 p-0"
                                                            title="Retry upload"
                                                        >
                                                            <RefreshCwIcon className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openImageEditor(file, index)}
                                                        disabled={isUploading}
                                                        className="h-7 w-7 p-0"
                                                        title="Edit/Crop image"
                                                    >
                                                        <EditIcon className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeFile(index)}
                                                        disabled={isUploading}
                                                        className="h-7 w-7 p-0"
                                                        title="Remove file"
                                                    >
                                                        <XIcon className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Status indicator row */}
                                            <div className="mb-2">
                                                {progress.isValidRatio === false && (
                                                    <div className="flex items-center space-x-1 text-amber-600">
                                                        <AlertTriangleIcon className="h-4 w-4" />
                                                        {/* <span className="text-xs">Invalid ratio</span> */}
                                                        <span className="text-xs">
                                                            {progress.error}
                                                        </span>
                                                    </div>
                                                )}
                                                {progress.isValidRatio === true && (
                                                    <div className="flex items-center space-x-1 text-green-600">
                                                        <CheckIcon className="h-4 w-4" />
                                                        <span className="text-xs">Valid ratio</span>
                                                    </div>
                                                )}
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
                    <Button
                        onClick={handleSubmit}
                        disabled={isUploading || files.length === 0 || !selectedGame || uploadProgress.some(p => p.isValidRatio === false)}
                    >
                        {isUploading ? 'Uploading...' : 'Upload'}
                    </Button>
                </DialogFooter>
            </DialogContent>

            {/* Image Editor Dialog */}
            <ImageEditor
                open={showImageEditor}
                onOpenChange={setShowImageEditor}
                imageFile={selectedFileForEdit}
                onCropComplete={handleCropComplete}
            />
        </Dialog>
    );
}; 