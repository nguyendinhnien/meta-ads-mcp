"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FiX } from "react-icons/fi";
import { ImageLibraryData } from "@/lib/types-gg";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";

interface DialogTagManageProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: "image" | "video";
    id: string;
    currentTags: string[];
    fileName?: string;
    onSaveTags: (id: string, tags: string[]) => void;
}

export const DialogTagManage = ({ 
    open, 
    onOpenChange, 
    type,
    id,
    currentTags,
    fileName,
    onSaveTags 
}: DialogTagManageProps) => {
    const [imageTags, setImageTags] = useState<string[]>([]);
    const [newTag, setNewTag] = useState("");
    const { updateGGImage, updateGGVideo } = useApiGGAsset();

    // Update tags when currentTags changes
    useEffect(() => {
        setImageTags([...currentTags]);
        setNewTag("");
    }, [currentTags]);

    // Check if there are any changes
    const hasChanges = () => {
        if (imageTags.length !== currentTags.length) return true;
        return !imageTags.every(tag => currentTags.includes(tag));
    };

    const handleAddTag = () => {
        const trimmedTag = newTag.trim();
        if (trimmedTag && !imageTags.includes(trimmedTag)) {
            setImageTags([...imageTags, trimmedTag]);
            setNewTag("");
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
            handleAddTag();
        }
    };

    const handleCancel = () => {
        setImageTags([...currentTags]);
        setNewTag("");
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
                    <div className="flex space-x-2">
                        <Input
                            placeholder="Enter new tag"
                            value={newTag}
                            onChange={(e) => setNewTag(e.target.value)}
                            onKeyPress={handleKeyPress}
                            className="flex-1"
                        />
                        <Button onClick={handleAddTag} disabled={!newTag.trim()}>
                            Add
                        </Button>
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
