"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PlusIcon, TrashIcon } from "lucide-react";
import { toast } from "sonner";

interface CreativeData {
    id: string;
    adGroupName: string;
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
        adGroupName: "",
        headlines: ["", ""],
        descriptions: [""],
        images: [""],
        videos: [""]
    });
    const [errors, setErrors] = useState<string[]>([]);

    // Initialize form data when editData changes
    React.useEffect(() => {
        if (editData && mode === 'edit') {
            setFormData({
                adGroupName: editData.adGroupName || "",
                headlines: editData.headlines.length > 0 ? editData.headlines : ["", ""],
                descriptions: editData.descriptions.length > 0 ? editData.descriptions : [""],
                images: editData.images.length > 0 ? editData.images : [""],
                videos: editData.videos.length > 0 ? editData.videos : [""]
            });
        } else {
            setFormData({
                adGroupName: "",
                headlines: ["", ""],
                descriptions: [""],
                images: [""],
                videos: [""]
            });
        }
        setErrors([]);
    }, [editData, mode, open]);

    const handleFieldChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors.includes(field)) {
            setErrors(prev => prev.filter(e => e !== field));
        }
    };

    const handleChange = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>, index: number, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: (prev[field] as string[]).map((item: string, i: number) =>
                i === index ? value : item
            )
        }));
        // Clear error when user starts typing
        if (errors.includes(field)) {
            setErrors(prev => prev.filter(e => e !== field));
        }
    };

    const addItem = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>) => {
        const maxItems = {
            headlines: 5,
            descriptions: 5,
            images: 20,
            videos: 20
        };

        if ((formData[field] as string[]).length < maxItems[field]) {
            setFormData(prev => ({
                ...prev,
                [field]: [...(prev[field] as string[]), ""]
            }));
        }
    };

    const removeItem = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>, index: number) => {
        const minItems = {
            headlines: 2,
            descriptions: 1,
            images: 0,
            videos: 0
        };

        if ((formData[field] as string[]).length > minItems[field]) {
            setFormData(prev => ({
                ...prev,
                [field]: (prev[field] as string[]).filter((_: string, i: number) => i !== index)
            }));
        }
    };

    const validateForm = () => {
        const newErrors: string[] = [];
        if (!formData.adGroupName.trim()) {
            newErrors.push("adGroupName");
        }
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
            adGroupName: formData.adGroupName.trim(),
            headlines: formData.headlines.filter(h => h.trim().length > 0),
            descriptions: formData.descriptions.filter(d => d.trim().length > 0),
            images: formData.images.filter(i => i.trim().length > 0),
            videos: formData.videos.filter(v => v.trim().length > 0)
        };

        onSubmit(newData);

        // Reset form
        setFormData({
            adGroupName: "",
            headlines: ["", ""],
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
            adGroupName: "",
            headlines: ["", ""],
            descriptions: [""],
            images: [""],
            videos: [""]
        });
        setErrors([]);
        onOpenChange(false);
    };

    const renderSection = (
        field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>,
        title: string,
        placeholder: string,
        minItems: number,
        maxItems: number,
        maxChars: number,
        isTextarea: boolean = false,
        isUrl: boolean = false
    ) => {
        const items = formData[field] as string[];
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{mode === 'edit' ? 'Edit Ad Creative' : 'Create Ad Creative'}</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    <div>
                        <Label htmlFor="ad-group-name" className={errors.includes("adGroupName") ? "text-destructive" : ""}>
                            Ad Group Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="ad-group-name"
                            placeholder="Enter ad group name"
                            value={formData.adGroupName}
                            onChange={e => handleFieldChange("adGroupName", e.target.value)}
                            className={errors.includes("adGroupName") ? "border-destructive focus-visible:ring-destructive" : ""}
                        />
                        {errors.includes("adGroupName") && (
                            <p className="text-sm text-destructive mt-1">Ad Group Name is required</p>
                        )}
                    </div>
                    {renderSection("headlines", "Headlines", "Enter headline", 2, 5, 30)}
                    {renderSection("descriptions", "Descriptions", "Enter description", 1, 5, 90, true)}
                    {renderSection("images", "Images", "Enter image URL", 0, 20, 500, false, true)}
                    {renderSection("videos", "Videos", "Enter YouTube URL", 0, 20, 500, false, true)}
                </div>

                <DialogFooter>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleClose}>
                            Close
                        </Button>
                        <Button onClick={handleSubmit}>
                            {mode === 'edit' ? 'Update Creative' : 'Create Creative'}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 