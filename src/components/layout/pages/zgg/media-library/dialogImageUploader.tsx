"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UploadIcon, XIcon, CheckIcon, AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { useKeys } from "@/providers/keys-provider";
import { GameConfig } from "@/lib/types";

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
}

// Validation constants
const MIN_DIMENSION = 300;
const VALID_RATIOS = [
    { width: 1.91, height: 1, name: "1.91:1" },
    { width: 1, height: 1, name: "1:1" },
    { width: 4, height: 5, name: "4:5" }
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

    const { uploadGGImage } = useApiAsset();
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

    // Validate image dimensions and aspect ratio
    const validateImage = (file: File): Promise<{ isValid: boolean; error?: string }> => {
        return new Promise((resolve) => {
            const img = new Image();
            const url = URL.createObjectURL(file);

            img.onload = () => {
                URL.revokeObjectURL(url);

                const { width, height } = img;

                // Check minimum dimensions
                if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
                    resolve({
                        isValid: false,
                        error: `Image dimensions must be at least ${MIN_DIMENSION}x${MIN_DIMENSION} pixels. Current: ${width}x${height}`
                    });
                    return;
                }

                // Check aspect ratio
                const aspectRatio = width / height;
                const isValidRatio = VALID_RATIOS.some(ratio => {
                    const targetRatio = ratio.width / ratio.height;
                    const tolerance = 0.01; // Allow small tolerance for rounding errors
                    return Math.abs(aspectRatio - targetRatio) <= tolerance;
                });

                if (!isValidRatio) {
                    const validRatioNames = VALID_RATIOS.map(r => r.name).join(", ");
                    resolve({
                        isValid: false,
                        error: `Image aspect ratio must be one of: ${validRatioNames}. Current ratio: ${aspectRatio.toFixed(2)}`
                    });
                    return;
                }

                resolve({ isValid: true });
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve({
                    isValid: false,
                    error: "Failed to load image for validation"
                });
            };

            img.src = url;
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFiles = Array.from(e.target.files || []);

        // Validate each file
        for (const file of newFiles) {
            const validation = await validateImage(file);

            if (!validation.isValid) {
                toast.error(`${file.name}: ${validation.error}`);
                continue; // Skip invalid files
            }
        }

        // Only add valid files
        const validFiles: File[] = [];
        for (const file of newFiles) {
            const validation = await validateImage(file);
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
            await uploadImageToAPI(file, index);
        } catch (error) {
            console.error("Retry upload failed:", error);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
        setUploadProgress(prev => prev.filter((_, i) => i !== index));
    };

    const uploadImageToAPI = async (file: File, index: number): Promise<void> => {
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

            const result = await uploadGGImage(workspaceCode, adAccountId, file);
            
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
            toast.error("Please select at least one file");
            return;
        }

        if (!selectedGame) {
            toast.error("Please select a game");
            return;
        }

        setIsUploading(true);
        
        try {
            // Upload files one by one
            for (let i = 0; i < files.length; i++) {
                await uploadImageToAPI(files[i], i);
            }
            
            toast.success("All images uploaded successfully!");
            onUpload({ files, selectedGame });
            
            // Reset form
            setFiles([]);
            setUploadProgress([]);
            setSelectedGame("");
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
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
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
                                    Images up to 10MB (JPG, PNG, GIF)
                                </p>
                                <p className="text-xs text-gray-500">
                                    Minimum dimensions: 300x300 pixels
                                </p>
                                <p className="text-xs text-gray-500">
                                    Supported ratios: 1.91:1, 1:1, 4:5
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    {/* File List with Progress */}
                    {files.length > 0 && (
                        <div className="space-y-3">
                            <Label>Selected Files ({files.length})</Label>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {files.map((file, index) => {
                                    const progress = uploadProgress[index];
                                    return (
                                        <div key={index} className="p-3 bg-gray-50 rounded border">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-sm font-medium truncate flex-1">{file.name}</span>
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
                    <Button onClick={handleSubmit} disabled={isUploading || files.length === 0 || !selectedGame}>
                        {isUploading ? 'Uploading...' : 'Upload'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 