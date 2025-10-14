"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PlusIcon, ImageIcon, XIcon, FileTextIcon, VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { DialogImageUploader } from "../media-library/dialogImageUploader";
import { DialogVideoUploader } from "../media-library/dialogVideoUploader";
import { ImageLibrary } from "../media-library/imageLibrary";
import { VideoLibrary } from "../media-library/videoLibrary";
import { ContentGenerator } from "../common/content-generator";
import { ImageLibraryData, YoutubeVideoLibraryData } from "@/lib/types-gg";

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
    externalLibraryImagesMap?: Map<string, string>;
    existingAdGroupNames?: string[];
}


export const DrawerCreative: React.FC<DrawerCreativeProps> = ({
    open,
    onOpenChange,
    onSubmit,
    editData = null,
    mode = 'add',
    externalLibraryImagesMap,
    existingAdGroupNames = []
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
    const [libraryImages, setLibraryImages] = useState<ImageLibraryData[]>([]);
    const [libraryVideos, setLibraryVideos] = useState<YoutubeVideoLibraryData[]>([]);

    // Store library data by id for efficient lookup
    const [libraryImagesMap, setLibraryImagesMap] = useState<Map<string, string>>(new Map());
    const [libraryVideosMap, setLibraryVideosMap] = useState<Map<string, { videoId: string, videoTitle: string }>>(new Map());

    const [activeTab, setActiveTab] = useState("content");
    const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
    const [uploadVideoDrawerOpen, setUploadVideoDrawerOpen] = useState(false);
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    const { getListGGImageAssets, getListGGYoutubeVideoAssets, generateContent } = useApiGGAsset();

    // Update library maps when libraryImages or libraryVideos change
    useEffect(() => {
        if (libraryImages && libraryImages.length > 0) {
            setLibraryImagesMap(prevMap => {
                const newImagesMap = new Map(prevMap); // Keep existing images
                libraryImages.forEach(imageLibrary => {
                    imageLibrary.accounts.forEach(image => {
                        const resourceName = `customers/${image.accountId}/assets/${image.assetId}`;
                        newImagesMap.set(resourceName, image.url);
                    });
                });
                return newImagesMap;
            });
        }
    }, [libraryImages]);

    // Merge external library images map when provided
    useEffect(() => {
        if (externalLibraryImagesMap && externalLibraryImagesMap.size > 0) {
            setLibraryImagesMap(prevMap => {
                const newImagesMap = new Map(prevMap);
                externalLibraryImagesMap.forEach((url, resourceName) => {
                    newImagesMap.set(resourceName, url);
                });
                return newImagesMap;
            });
        }
    }, [externalLibraryImagesMap]);

    useEffect(() => {
        if (libraryVideos && libraryVideos.length > 0) {
            setLibraryVideosMap(prevMap => {
                const newVideosMap = new Map(prevMap); // Keep existing videos
                libraryVideos.forEach(video => {
                    // Find the account that matches current adAccountId
                    const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);
                    if (matchingAccount) {
                        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;
                        newVideosMap.set(resourceName, { videoId: video.youtubeVideoId, videoTitle: video.fileName });
                    }
                });
                return newVideosMap;
            });
        }
    }, [libraryVideos, adAccountId]);

    // Function to fetch missing images
    const fetchMissingImages = useCallback(async (selectedImages: string[]) => {
        if (!selectedImages.length) return;

        // Extract IDs from resource names (split by '/' and get last element)
        const missingIds = selectedImages.filter(resourceName => !libraryImagesMap.has(resourceName)).map(resourceName => {
            const parts = resourceName.split('/');
            return parts[parts.length - 1];
        });

        if (missingIds.length === 0) return;

        try {
            const response = await getListGGImageAssets({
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
                        // Use the resource_name directly from the API response
                        if (image.resource_name) {
                            newImagesMap.set(image.resource_name, image.url);
                        }
                    });
                    return newImagesMap;
                });
            }
        } catch (error) {
            console.error("Error fetching missing images:", error);
        }
    }, [workspaceCode, adAccountId, getListGGImageAssets]);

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
            const response = await getListGGYoutubeVideoAssets({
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
                            newVideosMap.set(video.resource_name, { videoId: video.youtube_video_id, videoTitle: video.youtube_video_title });
                        }
                    });
                    return newVideosMap;
                });
            }
        } catch (error) {
            console.error("Error fetching missing videos:", error);
        }
    }, [workspaceCode, adAccountId, getListGGYoutubeVideoAssets, libraryVideosMap]);

    // Fetch missing images when selected images change
    useEffect(() => {
        const selectedImages = formData.images.filter(item => item && typeof item === 'string' && item.trim().length > 0);
        if (selectedImages.length > 0) {
            fetchMissingImages(selectedImages);
        }
    }, [formData.images, workspaceCode, adAccountId]);

    // Fetch missing videos when selected videos change
    useEffect(() => {
        const selectedVideos = formData.videos.filter(item => item && typeof item === 'string' && item.trim().length > 0);
        if (selectedVideos.length > 0) {
            fetchMissingVideos(selectedVideos);
        }
    }, [formData.videos, workspaceCode, adAccountId]);

    // Initialize form data when editData changes
    React.useEffect(() => {
        if (editData && mode === 'edit') {
            // Transform images back to resource_name array for editing
            const imageResourceNames = editData.images?.map((img: any) =>
                typeof img === 'string' ? img : img.resource_name
            ).filter((name: any) => name && typeof name === 'string') || [];

            // Transform videos back to resource_name array for editing
            const videoResourceNames = editData.videos?.map((video: any) =>
                typeof video === 'string' ? video : video.resource_name
            ).filter((name: any) => name && typeof name === 'string') || [];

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


    const handleFieldChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors.includes(field) || errors.includes(field + "Duplicate")) {
            setErrors(prev => prev.filter(e => e !== field && e !== field + "Duplicate"));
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
        if (errors.includes(field) || errors.includes(field + "Length") || errors.includes(field + "Duplicate")) {
            setErrors(prev => prev.filter(e => e !== field && e !== field + "Length" && e !== field + "Duplicate"));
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

        // Check for duplicate ad group name (case-insensitive)
        if (formData.adGroupName.trim()) {
            const currentAdGroupName = formData.adGroupName.trim().toLowerCase();
            const isDuplicate = existingAdGroupNames.some(name =>
                name.toLowerCase() === currentAdGroupName &&
                (mode === 'add' || (mode === 'edit' && editData && name.toLowerCase() !== editData.adGroupName.toLowerCase()))
            );
            if (isDuplicate) {
                newErrors.push("adGroupNameDuplicate");
            }
        }

        // Validate headlines
        const validHeadlines = formData.headlines.filter(h => h && typeof h === 'string' && h.trim().length > 0);
        if (validHeadlines.length < 2) {
            newErrors.push("headlines");
        }
        if (validHeadlines.some(h => h.length > 30)) {
            newErrors.push("headlinesLength");
        }
        // Check for duplicate headlines (case-insensitive)
        const headlineSet = new Set(validHeadlines.map(h => h.trim().toLowerCase()));
        if (headlineSet.size !== validHeadlines.length) {
            newErrors.push("headlinesDuplicate");
        }

        // Validate descriptions
        const validDescriptions = formData.descriptions.filter(d => d && typeof d === 'string' && d.trim().length > 0);
        if (validDescriptions.length < 1) {
            newErrors.push("descriptions");
        }
        if (validDescriptions.some(d => d.length > 90)) {
            newErrors.push("descriptionsLength");
        }
        // Check for duplicate descriptions (case-insensitive)
        const descriptionSet = new Set(validDescriptions.map(d => d.trim().toLowerCase()));
        if (descriptionSet.size !== validDescriptions.length) {
            newErrors.push("descriptionsDuplicate");
        }

        // Validate videos (from library)
        const validVideos = formData.videos.filter(v => v && typeof v === 'string' && v.trim().length > 0);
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
                url: imageAsset || null
            };
        });

        // Transform videos to include both resource_name and youtube_video_id
        const transformedVideos = formData.videos.map(resourceName => {
            // Find the video asset to get details using map for better performance
            const videoAsset = libraryVideosMap.get(resourceName);
            return {
                resource_name: resourceName,
                youtube_video_id: videoAsset?.videoId || null,
                youtube_video_title: videoAsset?.videoTitle || null
            };
        });

        const newData: CreativeData = {
            id: mode === 'edit' && editData ? editData.id : Date.now().toString(),
            adGroupName: formData.adGroupName.trim(),
            headlines: formData.headlines.filter(h => h && typeof h === 'string' && h.trim().length > 0),
            descriptions: formData.descriptions.filter(d => d && typeof d === 'string' && d.trim().length > 0),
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

    const handleImageSelect = (image: any) => {
        // Find the account that matches current adAccountId
        const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            toast.error("Image not available for current account");
            return;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        // Check if image is already selected by resource_name
        if (formData.images.includes(resourceName)) {
            // If already selected, unselect it
            setFormData(prev => ({
                ...prev,
                images: prev.images.filter(img => img !== resourceName)
            }));
            return;
        }

        // Check if max images limit reached
        if (formData.images.filter(img => img && typeof img === 'string' && img.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 images allowed");
            return;
        }

        // Add the selected image to libraryImagesMap immediately if not already there
        if (!libraryImagesMap.has(resourceName)) {
            setLibraryImagesMap(prevMap => {
                const newMap = new Map(prevMap);
                newMap.set(resourceName, matchingAccount.url);
                return newMap;
            });
        }
        // Add the selected image resource_name to the images array
        setFormData(prev => ({
            ...prev,
            images: [...prev.images, resourceName]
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

    const handleApplyContent = (content: string, field: 'headlines' | 'descriptions') => {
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
        } else if (currentItems.length < maxItems) {
            // Append new item if not at maximum
            setFormData(prev => ({
                ...prev,
                [field]: [...prev[field], content]
            }));
        }

        // Clear any existing errors for this field
        if (errors.includes(field) || errors.includes(field + "Length") || errors.includes(field + "Duplicate")) {
            setErrors(prev => prev.filter(e => e !== field && e !== field + "Length" && e !== field + "Duplicate"));
        }
    };




    const handleVideoSelect = (video: YoutubeVideoLibraryData) => {
        // Find the account that matches current adAccountId
        const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            toast.error("Video not available for current account");
            return;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        // Check if video is already selected by resource_name
        if (formData.videos.includes(resourceName)) {
            // If already selected, unselect it
            setFormData(prev => ({
                ...prev,
                videos: prev.videos.filter(v => v !== resourceName)
            }));
            return;
        }

        // Check if max videos limit reached
        if (formData.videos.filter(v => v && typeof v === 'string' && v.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 videos allowed");
            return;
        }

        // Add the selected video resource_name to the videos array
        setFormData(prev => ({
            ...prev,
            videos: [...prev.videos, resourceName]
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
        const hasError = errors.includes(field) || errors.includes(field + "Length") || errors.includes(field + "Duplicate");

        // Special handling for videos - show selected videos from library
        if (field === "videos") {
            const selectedVideos = items.filter(item => item && typeof item === 'string' && item.trim().length > 0);
            return (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <Label className={hasError ? "text-red-500" : ""}>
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
                                const thumbnailUrl = videoAsset ? `https://img.youtube.com/vi/${videoAsset.videoId}/mqdefault.jpg` : '';

                                return (
                                    <div key={index} className="relative group">
                                        <div className="aspect-video bg-gray-100 rounded border overflow-hidden">
                                            {thumbnailUrl ? (
                                                <img
                                                    src={thumbnailUrl}
                                                    alt={videoAsset?.videoTitle || `Video ${index + 1}`}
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
                                                <p className="truncate">{videoAsset.videoTitle}</p>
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
                        <p className="text-sm text-red-500">
                            {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
                            {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
                            {errors.includes(field + "Duplicate") && `Each ${title.slice(0, -1).toLowerCase()} must be unique`}
                        </p>
                    )}
                </div>
            );
        }

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className={hasError ? "text-red-500" : ""}>
                        {title} {hasError && <span className="text-red-500">*</span>}
                    </Label>
                    {/* <div className="text-sm text-muted-foreground">
                        {items.filter(item => item && typeof item === 'string' && item.trim().length > 0).length}/{maxItems}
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
                                    className={`flex-1 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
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
                                        className={`flex-1 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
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
                    <p className="text-sm text-red-500">
                        {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
                        {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
                        {errors.includes(field + "Duplicate") && `Each ${title.slice(0, -1).toLowerCase()} must be unique`}
                    </p>
                )}
            </div>
        );
    };

    const renderImagesSection = () => {
        const items = formData.images as string[];
        const hasError = errors.includes("images");
        const selectedImages = items.filter(item => item && typeof item === 'string' && item.trim().length > 0);

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className={hasError ? "text-red-500" : ""}>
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
                            const imageUrl = imageAsset || '';

                            // If image asset is not found, fetch it
                            // if (!imageAsset && resourceName) {
                            //     fetchMissingImages([resourceName]);
                            // }

                            return (
                                <div key={index} className="relative group">
                                    <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={imageUrl}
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
                                                <p>Loading...</p>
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
                                    <Label htmlFor="ad-group-name" className={errors.includes("adGroupName") || errors.includes("adGroupNameDuplicate") ? "text-red-500" : ""}>
                                        Ad Group Name <span className="text-red-500">*</span>
                                    </Label>
                                    <div className="w-full relative">

                                        <Textarea
                                            id="ad-group-name"
                                            placeholder="Enter ad group name"
                                            value={formData.adGroupName}
                                            onChange={e => handleFieldChange("adGroupName", e.target.value)}
                                            className={errors.includes("adGroupName") || errors.includes("adGroupNameDuplicate") ? "border-red-500 focus-visible:ring-red-500" : ""}
                                            maxLength={255}
                                        />
                                        <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                                            {formData.adGroupName.length}/{255}
                                        </div>
                                        {errors.includes("adGroupName") && (
                                            <p className="text-sm text-red-500 mt-1">Ad Group Name is required</p>
                                        )}
                                        {errors.includes("adGroupNameDuplicate") && (
                                            <p className="text-sm text-red-500 mt-1">This ad group name already exists</p>
                                        )}
                                    </div>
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
                                            isSelectionMode={true}
                                        />
                                    </div>
                                </div>
                            )}

                            {activeTab === "content" && (
                                <div className="h-full overflow-y-auto p-4">
                                    <ContentGenerator
                                        workspaceCode={workspaceCode}
                                        adAccountId={adAccountId}
                                        formData={{
                                            headlines: formData.headlines,
                                            descriptions: formData.descriptions
                                        }}
                                        onApplyContent={handleApplyContent}
                                    />
                                </div>
                            )}

                            {activeTab === "videos" && (
                                <div className="h-full flex flex-col">
                                    <div className="flex-1 overflow-y-auto p-4">
                                        <VideoLibrary
                                            workspaceCode={workspaceCode}
                                            adAccountId={adAccountId}
                                            selectedVideos={formData.videos}
                                            onVideoSelect={handleVideoSelect}
                                            onUploadClick={() => setUploadVideoDrawerOpen(true)}
                                            maxVideos={20}
                                            onVideoDataUpdate={setLibraryVideos}
                                            isSelectionMode={true}
                                        />
                                    </div>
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