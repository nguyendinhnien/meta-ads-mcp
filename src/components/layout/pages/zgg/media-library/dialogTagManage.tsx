"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { FiX } from "react-icons/fi";
import { CheckIcon } from "lucide-react";
import { GoogleMediaTagData } from "@/lib/types-gg";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";

const MAX_TAG_LENGTH = 20;
const MAX_TAGS = 8;

interface DialogTagManageProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: "image" | "video";
    id: string;
    currentTags: string[];
    fileName?: string;
    availableTags?: GoogleMediaTagData[];
    onSaveTags: (id: string, tags: string[]) => void;
}

export const DialogTagManage = ({
    open,
    onOpenChange,
    type,
    id,
    currentTags,
    fileName,
    availableTags = [],
    onSaveTags
}: DialogTagManageProps) => {
    const [imageTags, setImageTags] = useState<string[]>([]);
    const [newTag, setNewTag] = useState("");
    const [tagInputOpen, setTagInputOpen] = useState(false);
    const [tagInputWidth, setTagInputWidth] = useState<number | undefined>(undefined);
    const tagInputRef = useRef<HTMLDivElement>(null);
    const { updateGGImage, updateGGVideo } = useApiGGAsset();

    // Update tags when currentTags changes
    useEffect(() => {
        setImageTags([...currentTags]);
        setNewTag("");
    }, [currentTags]);

    // Filter and sort tags based on input
    const filteredTags = useMemo(() => {
        let filtered = availableTags;

        // Filter by input if there's a search query
        if (newTag.trim()) {
            const inputLower = newTag.toLowerCase();
            filtered = availableTags.filter(tag =>
                tag.tag.toLowerCase().includes(inputLower)
            );
        }

        // Sort: selected tags first, then unselected. Within each group, sort by totalImages/totalVideos descending
        return filtered.sort((a, b) => {
            const aSelected = imageTags.includes(a.tag);
            const bSelected = imageTags.includes(b.tag);

            // First, sort by selection status: selected tags first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Within the same selection status, sort by totalImages/totalVideos descending
            const aCount = type === 'image' ? (a.totalImages || 0) : (a.totalVideos || 0);
            const bCount = type === 'image' ? (b.totalImages || 0) : (b.totalVideos || 0);
            return bCount - aCount;
        });
    }, [newTag, availableTags, imageTags, type]);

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

    // Check if there are any changes
    const hasChanges = () => {
        if (imageTags.length !== currentTags.length) return true;
        return !imageTags.every(tag => currentTags.includes(tag));
    };

    const handleAddTag = () => {
        const trimmedTag = newTag.trim();

        if (!trimmedTag) return;

        if (trimmedTag.length > MAX_TAG_LENGTH) {
            toast.error(`Tag must be ${MAX_TAG_LENGTH} characters or less`);
            return;
        }

        if (imageTags.length >= MAX_TAGS) {
            toast.error(`Maximum ${MAX_TAGS} tags allowed`);
            return;
        }

        if (imageTags.includes(trimmedTag)) {
            toast.error("Tag already exists");
            return;
        }

        setImageTags([...imageTags, trimmedTag]);
        setNewTag("");
        setTagInputOpen(false);
    };

    const handleTagSelect = (selectedTag: string) => {
        if (imageTags.length >= MAX_TAGS) {
            toast.error(`Maximum ${MAX_TAGS} tags allowed`);
            return;
        }

        if (!imageTags.includes(selectedTag)) {
            setImageTags([...imageTags, selectedTag]);
            setNewTag("");
            setTagInputOpen(false);
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        console.log("Removing tag:", tagToRemove);
        setImageTags(prevTags => prevTags.filter(tag => tag !== tagToRemove));
    };

    const handleSaveTags = async () => {
        try {
            // Call API based on type
            if (type === "image") {
                console.log("Updating tags for image:", id, "Tags:", imageTags);
                const response = await updateGGImage(id, imageTags);
                console.log("Response:", response);
                if (response.result === "error") {
                    toast.error(String(response.message) || "Failed to update tags");
                    return;
                }
            } else if (type === "video") {
                console.log("Updating tags for video:", id, "Tags:", imageTags);
                const response = await updateGGVideo(id, imageTags);
                console.log("Response:", response);
                if (response.result === "error") {
                    toast.error(String(response.message) || "Failed to update tags");
                    return;
                }
            }

            // Call parent callback
            onSaveTags(id, imageTags);
            toast.success("Tags updated successfully!");
            onOpenChange(false);
        } catch (error) {
            toast.error("Failed to update tags");
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            // If there's a filtered tag that matches exactly, select it
            if (filteredTags.length > 0 && filteredTags[0].tag.toLowerCase() === newTag.trim().toLowerCase()) {
                const exactMatch = filteredTags[0].tag;
                if (!imageTags.includes(exactMatch)) {
                    if (imageTags.length >= MAX_TAGS) {
                        toast.error(`Maximum ${MAX_TAGS} tags allowed`);
                        return;
                    }
                    setImageTags([...imageTags, exactMatch]);
                    setNewTag("");
                    setTagInputOpen(false);
                    return;
                }
            }
            handleAddTag();
        }
    };

    const handleCancel = () => {
        setImageTags([...currentTags]);
        setNewTag("");
        setTagInputOpen(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Manage Tags</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="text-sm text-gray-600">
                        Managing tags for: <strong>{fileName || `${type} ${id}`}</strong>
                    </div>

                    {/* Add new tag */}
                    <div className="space-y-1">
                        <div className="flex space-x-2">
                            <Popover open={tagInputOpen} onOpenChange={setTagInputOpen} modal={false}>
                                <PopoverAnchor asChild>
                                    <div className="flex-1" ref={tagInputRef}>
                                        <Input
                                            placeholder="Enter new tag"
                                            value={newTag}
                                            maxLength={MAX_TAG_LENGTH}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value.length <= MAX_TAG_LENGTH) {
                                                    setNewTag(value);
                                                    setTagInputOpen(true);
                                                }
                                            }}
                                            onKeyPress={handleKeyPress}
                                            onFocus={() => setTagInputOpen(true)}
                                            className="flex-1"
                                            disabled={imageTags.length >= MAX_TAGS}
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
                                        if (target.closest('input[placeholder="Enter new tag"]')) {
                                            e.preventDefault();
                                        }
                                    }}
                                >
                                    <Command>
                                        <CommandList>
                                            {filteredTags.length === 0 ? (
                                                <CommandEmpty>
                                                    {newTag.trim() ? "No tags found" : "Start typing to search tags"}
                                                </CommandEmpty>
                                            ) : (
                                                <CommandGroup>
                                                    {filteredTags.slice(0, 10).map((tag) => {
                                                        const isSelected = imageTags.includes(tag.tag);
                                                        return (
                                                            <CommandItem
                                                                key={tag.id}
                                                                onSelect={() => {
                                                                    if (isSelected) {
                                                                        handleRemoveTag(tag.tag);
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
                                                                {(type === 'image' ? tag.totalImages : tag.totalVideos) > 0 && (
                                                                    <span className="ml-auto text-xs text-muted-foreground">
                                                                        {type === 'image' ? tag.totalImages : tag.totalVideos} {type === 'image' ? 'images' : 'videos'}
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
                                onClick={handleAddTag}
                                disabled={!newTag.trim() || imageTags.length >= MAX_TAGS || newTag.trim().length > MAX_TAG_LENGTH}
                            >
                                Add
                            </Button>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground px-1">
                            <span>{newTag.length}/{MAX_TAG_LENGTH} characters</span>
                            <span>{imageTags.length}/{MAX_TAGS} tags</span>
                        </div>
                    </div>

                    {/* Current tags */}
                    <div className="space-y-2">
                        <div className="text-sm font-medium">Current tags:</div>
                        <div className="flex flex-wrap gap-2">
                            {imageTags.map((tag, index) => (
                                <div
                                    key={index}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-full text-sm"
                                >
                                    <span>{tag}</span>
                                    <button
                                        type="button"
                                        className="ml-1 hover:text-red-500 focus:outline-none focus:text-red-500"
                                        onClick={() => handleRemoveTag(tag)}
                                    >
                                        <FiX className="h-3 w-3" />
                                    </button>
                                </div>
                            ))}
                            {imageTags.length === 0 && (
                                <div className="text-sm text-gray-500">No tags yet</div>
                            )}
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={handleCancel}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveTags} disabled={!hasChanges()}>
                            Save Changes
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
