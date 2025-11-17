"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { XIcon, CheckIcon, RefreshCwIcon, PlayIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { useKeys } from "@/providers/keys-provider";
import { GameConfig } from "@/lib/types";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { GoogleMediaTagData } from "@/lib/types-gg";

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
const MAX_TAG_LENGTH = 20;
const MAX_TAGS = 8;
const VALID_VIDEO_TYPES = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm'];
const MIN_DURATION = 10; // 10 seconds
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
    const [selectedGame, setSelectedGame] = useState<string>("");
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState<string>("");
    const [availableTags, setAvailableTags] = useState<GoogleMediaTagData[]>([]);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const [tagInputOpen, setTagInputOpen] = useState(false);
    const [tagInputWidth, setTagInputWidth] = useState<number | undefined>(undefined);
    const tagInputRef = useRef<HTMLDivElement>(null);

    const { uploadGGVideo, getListGGMediaTags } = useApiGGAsset();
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

    // Load tags when dialog opens
    useEffect(() => {
        if (!open || !workspaceCode.trim() || !adAccountId.trim()) {
            return;
        }

        let isMounted = true;

        const loadTags = async () => {
            setIsLoadingTags(true);
            try {
                const tags = await getListGGMediaTags({
                    workspaceCode,
                    adAccountId,
                    type: 'video'
                });
                if (isMounted) {
                    setAvailableTags(tags);
                }
            } catch (error) {
                console.error("Error loading tags:", error);
                if (isMounted) {
                    setAvailableTags([]);
                }
            } finally {
                if (isMounted) {
                    setIsLoadingTags(false);
                }
            }
        };

        loadTags();

        return () => {
            isMounted = false;
        };
    }, [open, workspaceCode, adAccountId]);

    // Filter and sort tags based on input
    const filteredTags = useMemo(() => {
        let filtered = availableTags;

        // Filter by input if there's a search query
        if (tagInput.trim()) {
            const inputLower = tagInput.toLowerCase();
            filtered = availableTags.filter(tag =>
                tag.tag.toLowerCase().includes(inputLower)
            );
        }

        // Sort: selected tags first, then unselected. Within each group, sort by totalVideos descending
        return filtered.sort((a, b) => {
            const aSelected = tags.includes(a.tag);
            const bSelected = tags.includes(b.tag);

            // First, sort by selection status: selected tags first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Within the same selection status, sort by totalVideos descending
            return (b.totalVideos || 0) - (a.totalVideos || 0);
        });
    }, [tagInput, availableTags, tags]);

    // Update input width when popover opens or input container changes
    useEffect(() => {
        if (tagInputOpen && tagInputRef.current) {
            const updateWidth = () => {
                if (tagInputRef.current) {
                    setTagInputWidth(tagInputRef.current.offsetWidth);
                }
            };
            // Update immediately
            updateWidth();
            // Also update after a short delay to ensure DOM is ready
            const timeoutId = setTimeout(updateWidth, 0);
            window.addEventListener('resize', updateWidth);
            return () => {
                clearTimeout(timeoutId);
                window.removeEventListener('resize', updateWidth);
            };
        }
    }, [tagInputOpen]);

    // Tag management functions
    const addTag = () => {
        const trimmedTag = tagInput.trim();
        if (!trimmedTag) return;

        if (trimmedTag.length > MAX_TAG_LENGTH) {
            toast.error(`Tag must be ${MAX_TAG_LENGTH} characters or less`);
            return;
        }

        if (tags.length >= MAX_TAGS) {
            toast.error(`Maximum ${MAX_TAGS} tags allowed`);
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
            // If there's a filtered tag that matches exactly, select it
            if (filteredTags.length > 0 && filteredTags[0].tag.toLowerCase() === tagInput.trim().toLowerCase()) {
                const exactMatch = filteredTags[0].tag;
                if (!tags.includes(exactMatch)) {
                    if (tags.length >= MAX_TAGS) {
                        toast.error(`Maximum ${MAX_TAGS} tags allowed`);
                        return;
                    }
                    setTags(prev => [...prev, exactMatch]);
                    setTagInput("");
                    setTagInputOpen(false);
                    return;
                }
            }
            addTag();
        }
    };

    const handleTagSelect = (selectedTag: string) => {
        if (!tags.includes(selectedTag)) {
            if (tags.length >= MAX_TAGS) {
                toast.error(`Maximum ${MAX_TAGS} tags allowed`);
                return;
            }
            setTags(prev => [...prev, selectedTag]);
            setTagInput("");
            setTagInputOpen(false);
        }
    };

    // Validate video file
    const validateVideo = (file: File): Promise<{ isValid: boolean; error?: string }> => {
        return new Promise((resolve) => {
            // Check file type
            if (!VALID_VIDEO_TYPES.includes(file.type)) {
                resolve({
                    isValid: false,
                    error: `Invalid video format. Supported formats: MP4`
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

            const result = await uploadGGVideo(workspaceCode, adAccountId, selectedGame, tags, file);

            clearInterval(progressInterval);

            if (result.result === "success") {
                // Update status to completed
                setUploadProgress(prev => prev.map((item, i) =>
                    i === index ? { ...item, status: 'completed', progress: 100 } : item
                ));
            } else {
                console.log(result);
                throw new Error(result.message || "Upload failed");
            }

        } catch (error) {
            console.log(error);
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

        if (!selectedGame) {
            toast.error("Please select a game");
            return;
        }

        setIsUploading(true);

        try {
            // Upload files one by one
            for (let i = 0; i < files.length; i++) {
                await uploadVideoToAPI(files[i], i);
            }

            toast.success("All videos uploaded successfully!");
            onUpload({ files, selectedGame, tags });

            // Reset form
            setFiles([]);
            setUploadProgress([]);
            setSelectedGame("");
            setTags([]);
            setTagInput("");
            onOpenChange(false);

        } catch (error) {
            toast.error("Some videos failed to upload");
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
        setTagInputOpen(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Upload Videos</DialogTitle>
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
                        <Label htmlFor="tag-input">Tags ({tags.length}/{MAX_TAGS})</Label>
                        <div className="space-y-1">
                            <div className="flex gap-2">
                                <Popover open={tagInputOpen} onOpenChange={setTagInputOpen} modal={false}>
                                    <PopoverAnchor asChild>
                                        <div className="flex-1" ref={tagInputRef}>
                                            <Input
                                                id="tag-input"
                                                value={tagInput}
                                                maxLength={MAX_TAG_LENGTH}
                                                autoComplete="off"
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length <= MAX_TAG_LENGTH) {
                                                        setTagInput(value);
                                                        setTagInputOpen(true);
                                                    }
                                                }}
                                                onKeyPress={handleTagInputKeyPress}
                                                onFocus={() => setTagInputOpen(true)}
                                                placeholder="Enter tag and press Enter"
                                                disabled={tags.length >= MAX_TAGS}
                                            />
                                        </div>
                                    </PopoverAnchor>
                                    <PopoverContent
                                        className="p-0"
                                        style={{
                                            width: tagInputWidth ? `${tagInputWidth}px` : undefined
                                        }}
                                        align="start"
                                        onOpenAutoFocus={(e) => e.preventDefault()}
                                        onInteractOutside={(e) => {
                                            // Prevent closing when clicking on the input
                                            const target = e.target as HTMLElement;
                                            if (target.closest('#tag-input')) {
                                                e.preventDefault();
                                            }
                                        }}
                                    >
                                        <Command>
                                            <CommandList>
                                                {isLoadingTags ? (
                                                    <div className="py-6 text-center text-sm text-muted-foreground">
                                                        Loading tags...
                                                    </div>
                                                ) : filteredTags.length === 0 ? (
                                                    <CommandEmpty>
                                                        {tagInput.trim() ? "No tags found" : "Start typing to search tags"}
                                                    </CommandEmpty>
                                                ) : (
                                                    <CommandGroup>
                                                        {filteredTags.slice(0, 10).map((tag) => {
                                                            const isSelected = tags.includes(tag.tag);
                                                            return (
                                                                <CommandItem
                                                                    key={tag.id}
                                                                    onSelect={() => {
                                                                        if (isSelected) {
                                                                            removeTag(tag.tag);
                                                                        } else {
                                                                            handleTagSelect(tag.tag);
                                                                        }
                                                                    }}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <span className={isSelected ? "font-medium" : ""}>{tag.tag}</span>
                                                                    {isSelected && (
                                                                        <CheckIcon className="ml-2 h-4 w-4 text-primary" />
                                                                    )}
                                                                    {tag.totalVideos > 0 && (
                                                                        <span className="ml-auto text-xs text-muted-foreground">
                                                                            {tag.totalVideos} videos
                                                                        </span>
                                                                    )}
                                                                </CommandItem>
                                                            );
                                                        })}
                                                    </CommandGroup>
                                                )}
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                                <Button
                                    type="button"
                                    onClick={addTag}
                                    disabled={!tagInput.trim() || tags.length >= MAX_TAGS || tagInput.trim().length > MAX_TAG_LENGTH}
                                    size="sm"
                                >
                                    <PlusIcon className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground px-1">
                                <span>{tagInput.length}/{MAX_TAG_LENGTH} characters</span>
                                <span>{tags.length}/{MAX_TAGS} tags</span>
                            </div>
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
                                    Videos up to 100MB (MP4)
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
                    <Button onClick={handleSubmit} disabled={isUploading || files.length === 0 || !selectedGame}>
                        {isUploading ? 'Uploading...' : 'Upload to YouTube Assets'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 