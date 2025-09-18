"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PlusIcon, TrashIcon, ImageIcon, XIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon, FileTextIcon, VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { getLanguageOptions } from "@/lib/gg-constants";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DrawerUploadCreative } from "./drawerUploadCreative";
import { DialogImageUploader } from "../media-library/dialogImageUploader";
import { DialogVideoUploader } from "../media-library/dialogVideoUploader";
import { ImageLibrary } from "../common/image-library";
import { VideoLibrary } from "../common/video-library";

interface CreativeData {
    id: string;
    adGroupName: string;
    headlines: string[];
    descriptions: string[];
    images: Array<{ resource_name: string; url: string | null }>;
    videos: Array<{ resource_name: string; youtube_video_id: string | null; youtube_video_title: string | null }>;
}

interface DrawerCreativeProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (data: CreativeData) => void;
    editData?: CreativeData | null;
    mode?: 'add' | 'edit';
}

interface ImageAsset {
    id: string;
    resource_name: string;
    name: string;
    url: string;
    type: string;
    size: number;
    width: number;
    height: number;
}

interface YouTubeVideoAsset {
    id: string;
    resource_name: string;
    youtube_video_id: string;
    youtube_video_title: string;
}

interface ImageLibraryData {
    currentPage: number;
    totalPages: number;
    pageLimit: number;
    totalRecords: number;
    images: ImageAsset[];
    ids: string[];
}

interface VideoLibraryData {
    currentPage: number;
    totalPages: number;
    pageLimit: number;
    totalRecords: number;
    videos: YouTubeVideoAsset[];
    ids: string[];
}

export const DrawerCreative: React.FC<DrawerCreativeProps> = ({
    open,
    onOpenChange,
    onSubmit,
    editData = null,
    mode = 'add'
}) => {
    const searchParams = useSearchParams();
    const adAccountId = searchParams.get("adAccountId") ?? "";
    const workspaceCode = searchParams.get("workspaceCode") ?? "";

    const [formData, setFormData] = useState<{
        adGroupName: string;
        headlines: string[];
        descriptions: string[];
        images: string[];
        videos: string[];
    }>({
        adGroupName: "",
        headlines: ["", "", "", "", ""],
        descriptions: ["", "", "", "", ""],
        images: [],
        videos: []
    });
    const [errors, setErrors] = useState<string[]>([]);
    const [libraryImages, setLibraryImages] = useState<ImageAsset[]>([]);
    const [libraryVideos, setLibraryVideos] = useState<YouTubeVideoAsset[]>([]);

    // Store library data by resource_name for efficient lookup
    const [libraryImagesMap, setLibraryImagesMap] = useState<Map<string, ImageAsset>>(new Map());
    const [libraryVideosMap, setLibraryVideosMap] = useState<Map<string, YouTubeVideoAsset>>(new Map());

    const [activeTab, setActiveTab] = useState("content");
    const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
    const [uploadVideoDrawerOpen, setUploadVideoDrawerOpen] = useState(false);
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    const { getListGGImages, getListGGYoutubeVideos, generateContent } = useApiGGAsset();

    // Update library maps when libraryImages or libraryVideos change
    useEffect(() => {
        if (libraryImages && libraryImages.length > 0) {
            setLibraryImagesMap(prevMap => {
                const newImagesMap = new Map(prevMap); // Keep existing images
                libraryImages.forEach(image => {
                    if (image.resource_name) {
                        newImagesMap.set(image.resource_name, image); // Replace if key exists
                    }
                });
                return newImagesMap;
            });
        }
    }, [libraryImages]);

    useEffect(() => {
        if (libraryVideos && libraryVideos.length > 0) {
            setLibraryVideosMap(prevMap => {
                const newVideosMap = new Map(prevMap); // Keep existing videos
                libraryVideos.forEach(video => {
                    if (video.resource_name) {
                        newVideosMap.set(video.resource_name, video); // Replace if key exists
                    }
                });
                return newVideosMap;
            });
        }
    }, [libraryVideos]);

    // Function to fetch missing images
    const fetchMissingImages = useCallback(async (selectedImages: string[]) => {
        if (!selectedImages.length) return;

        // Find images that don't exist in libraryImagesMap
        const missingImages = selectedImages.filter(resourceName =>
            resourceName.trim().length > 0 && !libraryImagesMap.has(resourceName)
        );

        if (missingImages.length === 0) return;

        // Extract IDs from resource names (split by '/' and get last element)
        const missingIds = missingImages.map(resourceName => {
            const parts = resourceName.split('/');
            return parts[parts.length - 1];
        }).filter(id => id && id.trim().length > 0);

        if (missingIds.length === 0) return;

        try {
            const response = await getListGGImages({
                workspaceCode,
                adAccountId,
                page: 1,
                search: "",
                limit: missingIds.length,
                inIds: missingIds,
            });

            if (response.images && response.images.length > 0) {
                setLibraryImagesMap(prevMap => {
                    const newImagesMap = new Map(prevMap);
                    response.images.forEach((image: any) => {
                        if (image.resource_name) {
                            newImagesMap.set(image.resource_name, image);
                        }
                    });
                    return newImagesMap;
                });
            }
        } catch (error) {
            console.error("Error fetching missing images:", error);
        }
    }, [libraryImagesMap, workspaceCode, adAccountId, getListGGImages]);

    // Function to fetch missing videos
    const fetchMissingVideos = useCallback(async (selectedVideos: string[]) => {
        if (!selectedVideos.length) return;

        // Find videos that don't exist in libraryVideosMap
        const missingVideos = selectedVideos.filter(resourceName =>
            resourceName.trim().length > 0 && !libraryVideosMap.has(resourceName)
        );

        if (missingVideos.length === 0) return;

        // Extract IDs from resource names (split by '/' and get last element)
        const missingIds = missingVideos.map(resourceName => {
            const parts = resourceName.split('/');
            return parts[parts.length - 1];
        }).filter(id => id && id.trim().length > 0);

        if (missingIds.length === 0) return;

        try {
            const response = await getListGGYoutubeVideos({
                workspaceCode,
                adAccountId,
                page: 1,
                search: "",
                limit: missingIds.length,
                inIds: missingIds,
            });

            if (response.videos && response.videos.length > 0) {
                setLibraryVideosMap(prevMap => {
                    const newVideosMap = new Map(prevMap);
                    response.videos.forEach((video: any) => {
                        if (video.resource_name) {
                            newVideosMap.set(video.resource_name, video);
                        }
                    });
                    return newVideosMap;
                });
            }
        } catch (error) {
            console.error("Error fetching missing videos:", error);
        }
    }, [libraryVideosMap, workspaceCode, adAccountId, getListGGYoutubeVideos]);

    // Fetch missing images when selected images change
    useEffect(() => {
        const selectedImages = formData.images.filter(item => item.trim().length > 0);
        if (selectedImages.length > 0) {
            fetchMissingImages(selectedImages);
        }
    }, [formData.images, workspaceCode, adAccountId, fetchMissingImages]);

    // Fetch missing videos when selected videos change
    useEffect(() => {
        const selectedVideos = formData.videos.filter(item => item.trim().length > 0);
        if (selectedVideos.length > 0) {
            fetchMissingVideos(selectedVideos);
        }
    }, [formData.videos, workspaceCode, adAccountId, fetchMissingVideos]);

    // Initialize form data when editData changes
    React.useEffect(() => {
        if (editData && mode === 'edit') {
            // Transform images back to resource_name array for editing
            const imageResourceNames = editData.images?.map((img: any) =>
                typeof img === 'string' ? img : img.resource_name
            ) || [];

            // Transform videos back to resource_name array for editing
            const videoResourceNames = editData.videos?.map((video: any) =>
                typeof video === 'string' ? video : video.resource_name
            ) || [];

            setFormData({
                adGroupName: editData.adGroupName || "",
                headlines: editData.headlines.length > 0 ? editData.headlines : ["", ""],
                descriptions: editData.descriptions.length > 0 ? editData.descriptions : [""],
                images: imageResourceNames,
                videos: videoResourceNames
            });
        } else {
            setFormData({
                adGroupName: "",
                headlines: ["", "", "", "", ""],
                descriptions: ["", "", "", "", ""],
                images: [],
                videos: []
            });
        }
        setErrors([]);
    }, [editData, mode, open]);

    // Content generation states
    const [contentType, setContentType] = useState("all");
    const [contentPrompt, setContentPrompt] = useState("");
    const [selectedLanguage, setSelectedLanguage] = useState("");
    const [generatedContent, setGeneratedContent] = useState<any>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    // Get language options
    const languageOptions = getLanguageOptions();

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

        // Validate videos (from library)
        const validVideos = formData.videos.filter(v => v.trim().length > 0);
        // Videos are now selected from library, so no URL validation needed

        setErrors(newErrors);
        return newErrors.length === 0;
    };

    const handleSubmit = () => {
        if (!validateForm()) {
            toast.error("Please fix the validation errors before submitting.");
            return;
        }

        // Transform images to include both resource_name and url
        const transformedImages = formData.images.map(resourceName => {
            // Find the image asset to get URL using map for better performance
            const imageAsset = libraryImagesMap.get(resourceName);
            return {
                resource_name: resourceName,
                url: imageAsset?.url || null
            };
        });

        // Transform videos to include both resource_name and youtube_video_id
        const transformedVideos = formData.videos.map(resourceName => {
            // Find the video asset to get details using map for better performance
            const videoAsset = libraryVideosMap.get(resourceName);
            return {
                resource_name: resourceName,
                youtube_video_id: videoAsset?.youtube_video_id || null,
                youtube_video_title: videoAsset?.youtube_video_title || null
            };
        });

        const newData: CreativeData = {
            id: mode === 'edit' && editData ? editData.id : Date.now().toString(),
            adGroupName: formData.adGroupName.trim(),
            headlines: formData.headlines.filter(h => h.trim().length > 0),
            descriptions: formData.descriptions.filter(d => d.trim().length > 0),
            images: transformedImages,
            videos: transformedVideos
        };

        onSubmit(newData);

        // Reset form
        setFormData({
            adGroupName: "",
            headlines: ["", "", "", "", ""],
            descriptions: ["", "", "", "", ""],
            images: [],
            videos: []
        });
        setErrors([]);

        onOpenChange(false);
        toast.success(mode === 'edit' ? "Creative updated successfully!" : "Creative created successfully!");
    };

    const handleClose = () => {
        // Reset form
        setFormData({
            adGroupName: "",
            headlines: ["", "", "", "", ""],
            descriptions: ["", "", "", "", ""],
            images: [],
            videos: []
        });
        setErrors([]);
        onOpenChange(false);
    };

    const handleImageSelect = (image: ImageAsset) => {
        // Check if image is already selected by resource_name
        if (formData.images.includes(image.resource_name)) {
            // If already selected, unselect it
            setFormData(prev => ({
                ...prev,
                images: prev.images.filter(img => img !== image.resource_name)
            }));
            return;
        }

        // Check if max images limit reached
        if (formData.images.filter(img => img.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 images allowed");
            return;
        }

        // Add the selected image resource_name to the images array
        setFormData(prev => ({
            ...prev,
            images: [...prev.images, image.resource_name]
        }));
    };

    const handleRemoveImage = (index: number) => {
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const isImageSelected = (resourceName: string) => {
        return formData.images.includes(resourceName);
    };

    const handleGenerateContent = async () => {
        if (!contentPrompt.trim()) {
            toast.error("Please enter a prompt");
            return;
        }

        if (!workspaceCode.trim()) {
            toast.error("Missing workspace code");
            return;
        }

        if (!selectedLanguage) {
            toast.error("Please select a language");
            return;
        }

        // Get language label from selected language ID
        const selectedLang = languageOptions.find(lang => lang.value === selectedLanguage);
        if (!selectedLang) {
            toast.error("Invalid language selection");
            return;
        }

        setIsGenerating(true);
        try {
            const result = await generateContent({
                workspaceCode,
                adAccountId,
                contentType,
                prompt: contentPrompt.trim(),
                language: selectedLang.label, // Use language label instead of ID
            });

            if (result && result.success) {
                setGeneratedContent(result.data);
                toast.success("Content generated successfully!");
            } else {
                toast.error("No content generated");
            }
        } catch (error) {
            console.error("Error generating content:", error);
            toast.error("Failed to generate content");
        } finally {
            setIsGenerating(false);
        }
    };

    const applyGeneratedContent = (content: string, field: 'headlines' | 'descriptions') => {
        const maxItems = field === 'headlines' ? 5 : 5; // Both have max 5 items
        const currentItems = formData[field];

        // Check if content already exists (case-insensitive)
        const isDuplicate = currentItems.some(item =>
            item.trim().toLowerCase() === content.trim().toLowerCase()
        );

        if (isDuplicate) {
            toast.error(`This ${field.slice(0, -1)} already exists in the ${field} section`);
            return;
        }

        // Find first empty field to fill
        const firstEmptyIndex = currentItems.findIndex(item => item.trim() === '');

        if (firstEmptyIndex !== -1) {
            // Fill the first empty field
            setFormData(prev => ({
                ...prev,
                [field]: prev[field].map((item: string, index: number) =>
                    index === firstEmptyIndex ? content : item
                )
            }));
            toast.success(`Generated ${field.slice(0, -1)} applied to empty field`);
        } else if (currentItems.length < maxItems) {
            // Append new item if not at maximum
            setFormData(prev => ({
                ...prev,
                [field]: [...prev[field], content]
            }));
            toast.success(`Generated ${field.slice(0, -1)} appended to ${field}`);
        } else {
            // Already at maximum
            toast.error(`${field.charAt(0).toUpperCase() + field.slice(1)} section is full (maximum ${maxItems} items)`);
        }
    };




    const handleVideoSelect = (video: YouTubeVideoAsset) => {
        // Check if video is already selected by resource_name
        if (formData.videos.includes(video.resource_name)) {
            // If already selected, unselect it
            setFormData(prev => ({
                ...prev,
                videos: prev.videos.filter(v => v !== video.resource_name)
            }));
            return;
        }

        // Check if max videos limit reached
        if (formData.videos.filter(v => v.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 videos allowed");
            return;
        }

        // Add the selected video resource_name to the videos array
        setFormData(prev => ({
            ...prev,
            videos: [...prev.videos, video.resource_name]
        }));
    };

    const isVideoSelected = (resourceName: string) => {
        return formData.videos.includes(resourceName);
    };

    const openYouTubeVideo = (youtubeVideoId: string) => {
        setSelectedVideoToPlay(youtubeVideoId);
    };

    const closeVideoPlayer = () => {
        setSelectedVideoToPlay(null);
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

        // Special handling for videos - show selected videos from library
        if (field === "videos") {
            const selectedVideos = items.filter(item => item.trim().length > 0);
            return (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <Label className={hasError ? "text-destructive" : ""}>
                            {title}
                        </Label>
                        <div className="text-sm text-muted-foreground">
                            {selectedVideos.length}/{maxItems}
                        </div>
                    </div>

                    {/* Display selected videos */}
                    {selectedVideos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            {selectedVideos.map((resourceName, index) => {
                                // Find the video asset to get details using map for better performance
                                const videoAsset = libraryVideosMap.get(resourceName);
                                const thumbnailUrl = videoAsset ? `https://img.youtube.com/vi/${videoAsset.youtube_video_id}/mqdefault.jpg` : '';

                                return (
                                    <div key={index} className="relative group">
                                        <div className="aspect-video bg-gray-100 rounded border overflow-hidden">
                                            {thumbnailUrl ? (
                                                <img
                                                    src={thumbnailUrl}
                                                    alt={videoAsset?.youtube_video_title || `Video ${index + 1}`}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}
                                            <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${thumbnailUrl ? 'hidden' : ''}`}>
                                                <div>
                                                    <VideoIcon className="w-4 h-4 mx-auto mb-1" />
                                                    <p>No Preview</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Video info overlay */}
                                        {videoAsset && (
                                            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white p-2 text-xs">
                                                <p className="truncate">{videoAsset.youtube_video_title}</p>
                                            </div>
                                        )}

                                        {/* Remove button overlay */}
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon"
                                            className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => removeItem(field, index)}
                                        >
                                            <XIcon className="w-3 h-3" />
                                        </Button>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <Button
                        type="button"
                        variant="link"
                        onClick={() => {
                            setActiveTab("videos");
                        }}
                        disabled={selectedVideos.length >= maxItems}
                        className="text-left"
                    >
                        <PlusIcon className="w-4 h-4 mr-2" />
                        Go to video library
                    </Button>

                    {hasError && (
                        <p className="text-sm text-destructive">
                            {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
                            {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
                        </p>
                    )}
                </div>
            );
        }

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className={hasError ? "text-destructive" : ""}>
                        {title} {hasError && <span className="text-destructive">*</span>}
                    </Label>
                    {/* <div className="text-sm text-muted-foreground">
                        {items.filter(item => item.trim().length > 0).length}/{maxItems}
                    </div> */}
                </div>

                {items.map((item, index) => (
                    <div key={index} className="flex gap-2">
                        {isTextarea ? (
                            <div className="w-full relative">
                            <Textarea
                                placeholder={placeholder}
                                value={item}
                                onChange={(e) => handleChange(field, index, e.target.value)}
                                className={`flex-1 ${hasError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                                maxLength={maxChars}
                            />
                                <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                                    {item.length}/{maxChars}
                                </div>
                            </div>
                        ) : (
                                <div className="w-full relative">
                                    <Input
                                        type={isUrl ? "url" : "text"}
                                        placeholder={placeholder}
                                        value={item}
                                        onChange={(e) => handleChange(field, index, e.target.value)}
                                        className={`flex-1 ${hasError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                                        maxLength={maxChars}
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs text-muted-foreground">
                                        {item.length}/{maxChars}
                                    </div>
                                </div>
                        )}
                        {/* <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => removeItem(field, index)}
                            disabled={items.length <= minItems}
                        >
                            <TrashIcon className="w-4 h-4" />
                        </Button> */}
                    </div>
                ))}

                {/* <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        addItem(field);
                    }}
                    disabled={items.length >= maxItems}
                    hidden={items.length >= maxItems}
                    className="w-full"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Add {title.slice(0, -1)}
                </Button> */}

                {hasError && (
                    <p className="text-sm text-destructive">
                        {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
                        {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
                    </p>
                )}
            </div>
        );
    };

    const renderImagesSection = () => {
        const items = formData.images as string[];
        const hasError = errors.includes("images");
        const selectedImages = items.filter(item => item.trim().length > 0);

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className={hasError ? "text-destructive" : ""}>
                        Images
                    </Label>
                    <div className="text-sm text-muted-foreground">
                        {selectedImages.length}/20
                    </div>
                </div>

                {/* Selected Images Grid */}
                {selectedImages.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 mb-4">
                        {selectedImages.map((resourceName, index) => {
                            // Find the image asset to get URL for display using map for better performance
                            const imageAsset = libraryImagesMap.get(resourceName);
                            const imageUrl = imageAsset?.url || '';

                            return (
                                <div key={index} className="relative group">
                                    <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={`Selected Image ${index + 1}`}
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                }}
                                            />
                                        ) : null}
                                        <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                            <div>
                                                <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                <p>No Preview</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Remove button overlay */}
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => handleRemoveImage(index)}
                                    >
                                        <XIcon className="w-3 h-3" />
                                    </Button>
                                </div>
                            );
                        })}
                    </div>
                )}

                <Button
                    type="button"
                    variant="link"
                    onClick={() => {
                        setActiveTab("images");
                    }}
                    disabled={selectedImages.length >= 20}
                    className="text-left"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Go to image library
                </Button>
            </div>
        );
    };

    const renderContentGenerator = () => {
        return (
            <div className="space-y-4">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="content-type" className="text-sm font-medium">Content Type</Label>
                            <Select value={contentType} onValueChange={setContentType}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select content type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Headlines & Descriptions</SelectItem>
                                    <SelectItem value="headlines">Headlines</SelectItem>
                                    <SelectItem value="descriptions">Descriptions</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="language" className="text-sm font-medium">Language</Label>
                            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                                <SelectContent>
                                    {languageOptions.map((lang) => (
                                        <SelectItem key={lang.value} value={lang.value}>
                                            {lang.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="content-prompt" className="text-sm font-medium">Prompt</Label>
                        <Textarea
                            id="content-prompt"
                            placeholder="Describe what kind of content you want to generate..."
                            className="min-h-[100px]"
                            value={contentPrompt}
                            onChange={(e) => setContentPrompt(e.target.value)}
                        />
                    </div>

                    <Button
                        className="w-full"
                        onClick={handleGenerateContent}
                        disabled={isGenerating || !contentPrompt.trim() || !selectedLanguage}
                    >
                        {isGenerating ? "Generating..." : "Generate Content"}
                    </Button>

                    {/* Generated Content Display */}
                    {generatedContent && (
                        <div className="space-y-4 mt-6 p-4 bg-gray-50 rounded-lg">
                            <h3 className="font-medium text-gray-900">Generated Content</h3>

                            {generatedContent.headlines && generatedContent.headlines.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-gray-700">Headlines</Label>
                                    {generatedContent.headlines.map((headline: string, index: number) => {
                                        const isDuplicate = formData.headlines.some(item =>
                                            item.trim().toLowerCase() === headline.trim().toLowerCase()
                                        );
                                        return (
                                            <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                                                <span className="text-sm text-gray-800 flex-1">{headline}</span>
                                                <Button
                                                    size="sm"
                                                    variant={isDuplicate ? "ghost" : "outline"}
                                                    onClick={() => applyGeneratedContent(headline, 'headlines')}
                                                    disabled={isDuplicate}
                                                    className="ml-2"
                                                >
                                                    {isDuplicate ? "Applied" : "Apply"}
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {generatedContent.descriptions && generatedContent.descriptions.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-gray-700">Descriptions</Label>
                                    {generatedContent.descriptions.map((description: string, index: number) => {
                                        const isDuplicate = formData.descriptions.some(item =>
                                            item.trim().toLowerCase() === description.trim().toLowerCase()
                                        );
                                        return (
                                            <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                                                <span className="text-sm text-gray-800 flex-1">{description}</span>
                                                <Button
                                                    size="sm"
                                                    variant={isDuplicate ? "ghost" : "outline"}
                                                    onClick={() => applyGeneratedContent(description, 'descriptions')}
                                                    disabled={isDuplicate}
                                                    className="ml-2"
                                                >
                                                    {isDuplicate ? "Applied" : "Apply"}
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div >
        );
    };



    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="mx-auto max-h-[90vh] w-[90vw] overflow-hidden p-0 sm:max-w-9/10">
                <div className="flex h-[90vh]">
                    {/* Main Form Content */}
                    <div className="w-1/3 flex flex-col h-full">
                        <div className="p-6 border-b bg-white flex-shrink-0">
                            <DialogHeader>
                                <DialogTitle>{mode === 'edit' ? 'Edit Ad Creative' : 'Create Ad Creative'}</DialogTitle>
                            </DialogHeader>
                        </div>

                        <div className="flex-1 p-6 overflow-y-auto min-h-0">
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
                                {renderImagesSection()}
                                {renderSection("videos", "Videos", "Select from library", 0, 20, 500, false, false)}
                            </div>
                        </div>

                        <div className="p-3 border-t bg-gray-50 flex-shrink-0">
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
                        </div>
                    </div>

                    {/* Right Side Panel with Tabs */}
                    <div className="w-2/3 border-l bg-gray-50 flex flex-col h-full">
                        <div className="p-4 border-b bg-white flex-shrink-0">
                            <div className="flex space-x-1">
                                <button
                                    onClick={() => setActiveTab("content")}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "content"
                                        ? "bg-blue-100 text-blue-700 border border-blue-200"
                                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                        }`}
                                >
                                    <FileTextIcon className="w-4 h-4" />
                                    Content Generator
                                </button>
                                <button
                                    onClick={() => setActiveTab("images")}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "images"
                                        ? "bg-blue-100 text-blue-700 border border-blue-200"
                                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                        }`}
                                >
                                    <ImageIcon className="w-4 h-4" />
                                    Image Library
                                </button>
                                <button
                                    onClick={() => setActiveTab("videos")}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "videos"
                                        ? "bg-blue-100 text-blue-700 border border-blue-200"
                                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                        }`}
                                >
                                    <VideoIcon className="w-4 h-4" />
                                    Video Library
                                </button>
                            </div>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-hidden">
                            {activeTab === "images" && (
                                <div className="h-full flex flex-col">
                                    <div className="flex-1 overflow-y-auto p-4">
                                        <ImageLibrary
                                            workspaceCode={workspaceCode}
                                            adAccountId={adAccountId}
                                            selectedImages={formData.images}
                                            onImageSelect={handleImageSelect}
                                            onUploadClick={() => setUploadDrawerOpen(true)}
                                            maxImages={20}
                                            onImageDataUpdate={setLibraryImages}
                                        />
                                    </div>
                                </div>
                            )}

                            {activeTab === "content" && (
                                <div className="h-full overflow-y-auto p-4">
                                    {renderContentGenerator()}
                                </div>
                            )}

                            {activeTab === "videos" && (
                                <div className="h-full overflow-y-auto p-4">
                                    <VideoLibrary
                                        workspaceCode={workspaceCode}
                                        adAccountId={adAccountId}
                                        selectedVideos={formData.videos}
                                        onVideoSelect={handleVideoSelect}
                                        onUploadClick={() => setUploadVideoDrawerOpen(true)}
                                        onVideoPlay={openYouTubeVideo}
                                        maxVideos={20}
                                        onVideoDataUpdate={setLibraryVideos}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </DialogContent>

            {/* Upload Creative Drawer */}
            <DialogImageUploader
                open={uploadDrawerOpen}
                onOpenChange={setUploadDrawerOpen}
                onUpload={(uploadedData: any) => {
                    // Handle uploaded creative data
                    console.log("Uploaded data:", uploadedData);
                    setUploadDrawerOpen(false);
                }}
            />

            <DialogVideoUploader
                open={uploadVideoDrawerOpen}
                onOpenChange={setUploadVideoDrawerOpen}
                onUpload={(uploadedData: any) => {
                    // Handle uploaded creative data
                    console.log("Uploaded data:", uploadedData);
                    setUploadVideoDrawerOpen(false);
                }}
            />

            {/* Inline YouTube Video Player */}
            {selectedVideoToPlay && (
                <Dialog open={!!selectedVideoToPlay} onOpenChange={() => closeVideoPlayer()}>
                    <DialogContent className="max-w-4xl max-h-[80vh] p-5">
                        <DialogHeader>
                            <DialogTitle>YouTube Video Player</DialogTitle>
                        </DialogHeader>
                        <div className="relative">
                            {/* Close button */}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute top-16 right-2 z-10 bg-black bg-opacity-50 text-white hover:bg-black hover:bg-opacity-70"
                                onClick={closeVideoPlayer}
                            >
                                <XIcon className="w-4 h-4" />
                            </Button>

                            {/* YouTube iframe */}
                            <div className="aspect-video w-full">
                                <iframe
                                    src={`https://www.youtube.com/embed/${selectedVideoToPlay}?autoplay=1&rel=0`}
                                    title="YouTube video player"
                                    frameBorder="2"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="w-full h-full"
                                />
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </Dialog>
    );
}; 