"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { PlusIcon, TrashIcon } from "lucide-react";
import { toast } from "sonner";

interface CreativeData {
    id: string;
    headlines: string[];
    descriptions: string[];
    images: string[];
    videos: string[];
}

interface DrawerCreativeProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (data: CreativeData) => void;
    editData?: CreativeData | null;
    mode?: 'add' | 'edit';
}

export const DrawerCreative: React.FC<DrawerCreativeProps> = ({
    open,
    onOpenChange,
    onSubmit,
    editData = null,
    mode = 'add'
}) => {
    const [formData, setFormData] = useState({
        headlines: [""],
        descriptions: [""],
        images: [""],
        videos: [""]
    });
    const [errors, setErrors] = useState<string[]>([]);

    // Initialize form data when editData changes
    React.useEffect(() => {
        if (editData && mode === 'edit') {
            setFormData({
                headlines: editData.headlines.length > 0 ? editData.headlines : [""],
                descriptions: editData.descriptions.length > 0 ? editData.descriptions : [""],
                images: editData.images.length > 0 ? editData.images : [""],
                videos: editData.videos.length > 0 ? editData.videos : [""]
            });
        } else {
            setFormData({
                headlines: [""],
                descriptions: [""],
                images: [""],
                videos: [""]
            });
        }
        setErrors([]);
    }, [editData, mode, open]);

    const handleChange = (field: string, index: number, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: prev[field as keyof typeof prev].map((item, i) =>
                i === index ? value : item
            )
        }));
        // Clear error when user starts typing
        if (errors.includes(field)) {
            setErrors(prev => prev.filter(e => e !== field));
        }
    };

    const addItem = (field: string) => {
        const maxItems = {
            headlines: 5,
            descriptions: 5,
            images: 20,
            videos: 20
        };

        if (formData[field as keyof typeof formData].length < maxItems[field as keyof typeof maxItems]) {
            setFormData(prev => ({
                ...prev,
                [field]: [...prev[field as keyof typeof prev], ""]
            }));
        }
    };

    const removeItem = (field: string, index: number) => {
        const minItems = {
            headlines: 2,
            descriptions: 1,
            images: 0,
            videos: 0
        };

        if (formData[field as keyof typeof formData].length > minItems[field as keyof typeof minItems]) {
            setFormData(prev => ({
                ...prev,
                [field]: prev[field as keyof typeof prev].filter((_, i) => i !== index)
            }));
        }
    };

    const validateForm = () => {
        const newErrors: string[] = [];

        // Validate headlines
        const validHeadlines = formData.headlines.filter(h => h.trim().length > 0);
        if (validHeadlines.length < 2) {
            newErrors.push("headlines");
        }
        if (validHeadlines.some(h => h.length > 30)) {
            newErrors.push("headlinesLength");
        }

        // Validate descriptions
        const validDescriptions = formData.descriptions.filter(d => d.trim().length > 0);
        if (validDescriptions.length < 1) {
            newErrors.push("descriptions");
        }
        if (validDescriptions.some(d => d.length > 90)) {
            newErrors.push("descriptionsLength");
        }

        // Validate videos (YouTube URLs)
        const validVideos = formData.videos.filter(v => v.trim().length > 0);
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
        if (validVideos.some(v => !youtubeRegex.test(v))) {
            newErrors.push("videos");
        }

        setErrors(newErrors);
        return newErrors.length === 0;
    };

    const handleSubmit = () => {
        if (!validateForm()) {
            toast.error("Please fix the validation errors before submitting.");
            return;
        }

        const newData: CreativeData = {
            id: mode === 'edit' && editData ? editData.id : Date.now().toString(),
            headlines: formData.headlines.filter(h => h.trim().length > 0),
            descriptions: formData.descriptions.filter(d => d.trim().length > 0),
            images: formData.images.filter(i => i.trim().length > 0),
            videos: formData.videos.filter(v => v.trim().length > 0)
        };

        onSubmit(newData);

        // Reset form
        setFormData({
            headlines: [""],
            descriptions: [""],
            images: [""],
            videos: [""]
        });
        setErrors([]);

        onOpenChange(false);
        toast.success(mode === 'edit' ? "Creative updated successfully!" : "Creative created successfully!");
    };

    const handleClose = () => {
        // Reset form
        setFormData({
            headlines: [""],
            descriptions: [""],
            images: [""],
            videos: [""]
        });
        setErrors([]);
        onOpenChange(false);
    };

    const renderSection = (
        field: string,
        title: string,
        placeholder: string,
        minItems: number,
        maxItems: number,
        maxChars: number,
        isTextarea: boolean = false,
        isUrl: boolean = false
    ) => {
        const items = formData[field as keyof typeof formData] as string[];
        const hasError = errors.includes(field) || errors.includes(field + "Length");

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className={hasError ? "text-destructive" : ""}>
                        {title} {hasError && <span className="text-destructive">*</span>}
                    </Label>
                    <div className="text-sm text-muted-foreground">
                        {items.filter(item => item.trim().length > 0).length}/{maxItems}
                    </div>
                </div>

                {items.map((item, index) => (
                    <div key={index} className="flex gap-2">
                        {isTextarea ? (
                            <Textarea
                                placeholder={placeholder}
                                value={item}
                                onChange={(e) => handleChange(field, index, e.target.value)}
                                className={`flex-1 ${hasError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                                maxLength={maxChars}
                            />
                        ) : (
                            <Input
                                type={isUrl ? "url" : "text"}
                                placeholder={placeholder}
                                value={item}
                                onChange={(e) => handleChange(field, index, e.target.value)}
                                className={`flex-1 ${hasError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                                maxLength={maxChars}
                            />
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => removeItem(field, index)}
                            disabled={items.length <= minItems}
                        >
                            <TrashIcon className="w-4 h-4" />
                        </Button>
                    </div>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => addItem(field)}
                    disabled={items.length >= maxItems}
                    className="w-full"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Add {title.slice(0, -1)}
                </Button>

                {hasError && (
                    <p className="text-sm text-destructive">
                        {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
                        {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
                        {errors.includes("videos") && field === "videos" && "Please enter valid YouTube URLs"}
                    </p>
                )}
            </div>
        );
    };

    return (
        <Drawer open={open} onOpenChange={onOpenChange} direction="right">
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>{mode === 'edit' ? 'Edit Ad Creative' : 'Create Ad Creative'}</DrawerTitle>
                </DrawerHeader>

                <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                    {renderSection("headlines", "Headlines", "Enter headline", 2, 5, 30)}
                    {renderSection("descriptions", "Descriptions", "Enter description", 1, 5, 90, true)}
                    {renderSection("images", "Images", "Enter image URL", 0, 20, 500, false, true)}
                    {renderSection("videos", "Videos", "Enter YouTube URL", 0, 20, 500, false, true)}
                </div>

                <DrawerFooter>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleClose}>
                            Close
                        </Button>
                        <Button onClick={handleSubmit}>
                            {mode === 'edit' ? 'Update Creative' : 'Create Creative'}
                        </Button>
                    </div>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}; 