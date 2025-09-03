"use client";

import React, { useState, useEffect } from "react";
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
    const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
    const [isLoadingVideoLibrary, setIsLoadingVideoLibrary] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [currentVideoPage, setCurrentVideoPage] = useState(1);
    const [totalVideoPages, setTotalVideoPages] = useState(0);
    const [totalVideoRecords, setTotalVideoRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);
    const [videoPageLimit, setVideoPageLimit] = useState(20);
    const [aspectRatio, setAspectRatio] = useState("all");
    const [activeTab, setActiveTab] = useState("content");
    const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
    const [uploadVideoDrawerOpen, setUploadVideoDrawerOpen] = useState(false);
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    const { getListGGImages, getListGGYoutubeVideos, isLoading: isLoadingImages, generateContent } = useApiGGAsset();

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
            // Find the image asset to get URL
            const imageAsset = libraryImages.find(img => img.resource_name === resourceName);
            return {
                resource_name: resourceName,
                url: imageAsset?.url || null
            };
        });

        // Transform videos to include both resource_name and youtube_video_id
        const transformedVideos = formData.videos.map(resourceName => {
            // Find the video asset to get details
            const videoAsset = libraryVideos.find(video => video.resource_name === resourceName);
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
            // toast.success("Image has been removed from selection");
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
        // toast.success("Image has been added to the list");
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

    const loadImagesFromLibraryWithLimit = async (page: number, limit: number) => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            toast.error("Missing workspace code or ad account ID");
            return;
        }

        setIsLoadingLibrary(true);
        try {
            const result = await getListGGImages({
                workspaceCode,
                adAccountId,
                page,
                limit,
                aspectRatio
            });

            if (result.images && result.images.length > 0) {
                setLibraryImages(result.images);
                setCurrentPage(result.currentPage || page);
                setTotalPages(result.totalPages || 0);
                setTotalRecords(result.totalRecords || 0);
                // toast.success(`Loaded ${result.images.length} images`);
            } else {
                setLibraryImages([]);
                setCurrentPage(1);
                setTotalPages(0);
                setTotalRecords(0);
                // toast.info("No images found");
            }
        } catch (error) {
            setLibraryImages([]);
            setCurrentPage(1);
            setTotalPages(0);
            setTotalRecords(0);
            toast.error("Cannot load image list");
        } finally {
            setIsLoadingLibrary(false);
        }
    };

    const loadImagesFromLibrary = async (page: number = 1) => {
        // Use current pageLimit state
        await loadImagesFromLibraryWithLimit(page, pageLimit);
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            loadImagesFromLibrary(newPage);
        }
    };

    const handleLimitChange = (newLimit: number) => {
        setPageLimit(newLimit);
        setCurrentPage(1);
        // Use the new limit value directly instead of relying on state
        loadImagesFromLibraryWithLimit(1, newLimit);
    };

    const handleAspectRatioChange = (newAspectRatio: string) => {
        setAspectRatio(newAspectRatio);
        setCurrentPage(1);
        loadImagesFromLibrary(1);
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


    // Load images when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadImagesFromLibrary(1);
        }
    }, [workspaceCode, adAccountId]);

    const loadVideosFromLibrary = async (page: number = 1) => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            toast.error("Missing workspace code or ad account ID");
            return;
        }

        setIsLoadingVideoLibrary(true);
        try {
            const result = await getListGGYoutubeVideos({
                workspaceCode,
                adAccountId,
                page,
                search: undefined,
                limit: videoPageLimit
            });

            if (result.videos && result.videos.length > 0) {
                setLibraryVideos(result.videos);
                setCurrentVideoPage(result.currentPage || page);
                setTotalVideoPages(result.totalPages || 0);
                setTotalVideoRecords(result.totalRecords || 0);
            } else {
                setLibraryVideos([]);
                setCurrentVideoPage(1);
                setTotalVideoPages(0);
                setTotalVideoRecords(0);
            }
        } catch (error) {
            setLibraryVideos([]);
            setCurrentVideoPage(1);
            setTotalVideoPages(0);
            setTotalVideoRecords(0);
            toast.error("Cannot load YouTube video list");
        } finally {
            setIsLoadingVideoLibrary(false);
        }
    };

    const handleVideoPageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalVideoPages) {
            setCurrentVideoPage(newPage);
            loadVideosFromLibrary(newPage);
        }
    };

    const handleVideoLimitChange = (newLimit: number) => {
        setVideoPageLimit(newLimit);
        setCurrentVideoPage(1);
        loadVideosFromLibrary(1);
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

    // Load videos when video tab is activated
    useEffect(() => {
        if (activeTab === "videos" && workspaceCode && adAccountId) {
            loadVideosFromLibrary(1);
        }
    }, [activeTab, workspaceCode, adAccountId]);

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
                                // Find the video asset to get details
                                const videoAsset = libraryVideos.find(video => video.resource_name === resourceName);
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
                            // Find the image asset to get URL for display
                            const imageAsset = libraryImages.find(img => img.resource_name === resourceName);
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

    const renderVideoLibrary = () => {
        return (
            <div className="space-y-4">
                {/* Pagination Controls for Videos */}
                <div className="flex items-center justify-between pb-4 border-b">
                    {/* Left side: Items per page */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-end">
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => setUploadVideoDrawerOpen(true)}
                            >
                                Upload
                            </Button>
                        </div>
                    </div>

                    {/* Right side: Navigation buttons */}
                    <div className="flex items-center gap-2">
                        <Label htmlFor="video-rows-per-page" className="text-sm font-medium">
                            Videos per page
                        </Label>
                        <Select
                            value={videoPageLimit.toString()}
                            onValueChange={(value) => handleVideoLimitChange(Number(value))}
                        >
                            <SelectTrigger className="w-20" id="video-rows-per-page">
                                <SelectValue placeholder={videoPageLimit} />
                            </SelectTrigger>
                            <SelectContent side="top">
                                {[10, 20, 30, 40, 50].map((pageSize) => (
                                    <SelectItem key={pageSize} value={`${pageSize}`}>
                                        {pageSize}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleVideoPageChange(1)}
                            disabled={currentVideoPage <= 1}
                        >
                            <span className="sr-only">Go to first page</span>
                            <ChevronsLeftIcon className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleVideoPageChange(currentVideoPage - 1)}
                            disabled={currentVideoPage <= 1}
                        >
                            <span className="sr-only">Go to previous page</span>
                            <ChevronLeftIcon className="w-4 h-4" />
                        </Button>
                        {/* Center: Page status */}
                        <div className="px-2 flex items-center justify-center text-sm font-medium">
                            Page {currentVideoPage} of {totalVideoPages}
                        </div>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleVideoPageChange(currentVideoPage + 1)}
                            disabled={currentVideoPage >= totalVideoPages}
                        >
                            <span className="sr-only">Go to next page</span>
                            <ChevronRightIcon className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleVideoPageChange(totalVideoPages)}
                            disabled={currentVideoPage >= totalVideoPages}
                        >
                            <span className="sr-only">Go to last page</span>
                            <ChevronsRightIcon className="w-4 h-4" />
                        </Button>
                    </div>
                </div>

                {/* Video Grid */}
                {libraryVideos.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2">
                        {libraryVideos.map((video, index) => {
                            const isSelected = isVideoSelected(video.resource_name);
                            const thumbnailUrl = `https://img.youtube.com/vi/${video.youtube_video_id}/mqdefault.jpg`;

                            return (
                                <div
                                    key={video.id || index}
                                    className={`relative bg-white rounded-lg border cursor-pointer hover:border-blue-500 hover:shadow-md transition-all ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                                        }`}
                                    onClick={() => handleVideoSelect(video)}
                                >
                                    {/* Video Thumbnail */}
                                    <div className="relative aspect-video bg-gray-100 rounded-t-lg overflow-hidden">
                                        <img
                                            src={thumbnailUrl}
                                            alt={video.youtube_video_title}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                                e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                            }}
                                        />
                                        <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${thumbnailUrl ? 'hidden' : ''}`}>
                                            <div>
                                                <VideoIcon className="w-8 h-8 mx-auto mb-2" />
                                                <p>No Preview</p>
                                            </div>
                                        </div>

                                        {/* Play Button Overlay - Only covers thumbnail area */}
                                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 hover:opacity-100 transition-opacity">
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                className="bg-white text-black hover:bg-gray-100"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openYouTubeVideo(video.youtube_video_id);
                                                }}
                                            >
                                                <VideoIcon className="w-4 h-4 mr-1" />
                                                Play
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Video Info */}
                                    <div className="p-3">
                                        <h3
                                            className="font-medium text-sm text-gray-900 mb-2"
                                            title={video.youtube_video_title}
                                            style={{
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis'
                                            }}
                                        >
                                            {video.youtube_video_title}
                                        </h3>
                                        <div className="flex items-center justify-between text-xs text-gray-500">
                                            <span>ID: {video.youtube_video_id}</span>
                                            <span className="text-blue-600">Click to select</span>
                                        </div>
                                    </div>

                                    {/* Selection indicator */}
                                    {isSelected && (
                                        <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                                            <span className="text-xs">✓</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-500">
                        <VideoIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p>No YouTube videos found</p>
                        <p className="text-sm">Videos will load automatically from your ad account</p>
                        </div>
                )}

                {/* Loading state */}
                {isLoadingVideoLibrary && (
                    <div className="text-center py-8 text-gray-500">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                        <p>Loading videos...</p>
                    </div>
                )}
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
                                        <div className="space-y-4">
                                            {/* Pagination Controls - Always on top */}
                                            {totalPages >= 0 && (
                                                <div className="flex items-center justify-between pb-4 border-b">
                                                    {/* Left side: Items per page */}
                                                    <div className="flex items-center gap-2">
                                                        <Label htmlFor="aspect-ratio" className="text-sm font-medium">
                                                            Aspect Ratio
                                                        </Label>
                                                        <Select
                                                            value={aspectRatio}
                                                            onValueChange={(value) => handleAspectRatioChange(value)}
                                                        >
                                                            <SelectTrigger className="w-40">
                                                                <SelectValue placeholder="All" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="all">All</SelectItem>
                                                                <SelectItem value="portrait">Portrait</SelectItem>
                                                                <SelectItem value="landscape">Landscape</SelectItem>
                                                                <SelectItem value="square">Square</SelectItem>
                                                            </SelectContent>
                                                        </Select>

                                                        <div className="flex items-end">
                                                            <Button
                                                                variant="outline"
                                                                className="w-full"
                                                                onClick={() => setUploadDrawerOpen(true)}
                                                            >
                                                                Upload
                                                            </Button>
                                                        </div>
                                                        {/* </div> */}
                                                    </div>

                                                    {/* Right side: Navigation buttons */}
                                                    <div className="flex items-center gap-2">
                                                        <Label htmlFor="rows-per-page" className="text-sm font-medium">
                                                            Images per page
                                                        </Label>
                                                        <Select
                                                            value={pageLimit.toString()}
                                                            onValueChange={(value) => handleLimitChange(Number(value))}
                                                        >
                                                            <SelectTrigger className="w-20" id="rows-per-page">
                                                                <SelectValue placeholder={pageLimit} />
                                                            </SelectTrigger>
                                                            <SelectContent side="top">
                                                                {[10, 20, 30, 40, 50].map((pageSize) => (
                                                                    <SelectItem key={pageSize} value={`${pageSize}`}>
                                                                        {pageSize}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <Button
                                                            variant="outline"
                                                            className="h-8 w-8 p-0"
                                                            onClick={() => handlePageChange(1)}
                                                            disabled={currentPage <= 1}
                                                        >
                                                            <span className="sr-only">Go to first page</span>
                                                            <ChevronsLeftIcon className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            className="h-8 w-8 p-0"
                                                            onClick={() => handlePageChange(currentPage - 1)}
                                                            disabled={currentPage <= 1}
                                                        >
                                                            <span className="sr-only">Go to previous page</span>
                                                            <ChevronLeftIcon className="w-4 h-4" />
                                                        </Button>
                                                        {/* Center: Page status */}
                                                        <div className="px-2 flex items-center justify-center text-sm font-medium">
                                                            Page {currentPage} of {totalPages}
                                                        </div>
                                                        <Button
                                                            variant="outline"
                                                            className="h-8 w-8 p-0"
                                                            onClick={() => handlePageChange(currentPage + 1)}
                                                            disabled={currentPage >= totalPages}
                                                        >
                                                            <span className="sr-only">Go to next page</span>
                                                            <ChevronRightIcon className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            className="h-8 w-8 p-0"
                                                            onClick={() => handlePageChange(totalPages)}
                                                            disabled={currentPage >= totalPages}
                                                        >
                                                            <span className="sr-only">Go to last page</span>
                                                            <ChevronsRightIcon className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Image Grid - 5 columns */}
                                            {libraryImages.length > 0 ? (
                                                <div className="grid grid-cols-5 gap-2">
                                                    {libraryImages.map((image, index) => {
                                                        const isSelected = isImageSelected(image.resource_name);
                                                        return (
                                                            <div
                                                                key={image.id || index}
                                                                className={`relative aspect-square bg-gray-100 rounded border cursor-pointer hover:border-blue-500 hover:shadow-md transition-all ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                                                                    }`}
                                                                onClick={() => {
                                                                    if (image.resource_name) {
                                                                        handleImageSelect(image);
                                                                    } else {
                                                                        toast.error("Cannot get image resource name");
                                                                    }
                                                                }}
                                                                title={`${image.name || 'Image'} - ${image.width}x${image.height}${isSelected ? ' (Selected)' : ''}`}
                                                            >
                                                                {image.url ? (
                                                                    <img
                                                                        src={image.url}
                                                                        alt={image.name || `Image ${index + 1}`}
                                                                        className="w-full h-full object-contain rounded"
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                                        }}
                                                                    />
                                                                ) : null}
                                                                <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${image.url ? 'hidden' : ''}`}>
                                                                    <div>
                                                                        <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                                        <p>No Preview</p>
                                                                    </div>
                                                                </div>

                                                                {/* Selection indicator */}
                                                                {isSelected && (
                                                                    <div className="absolute bottom-1 right-1 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                                                                        <span className="text-xs">✓</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="text-center py-8 text-gray-500">
                                                    <ImageIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                                    <p>No images found</p>
                                                    <p className="text-sm">Images will load automatically from your ad account</p>
                                                </div>
                                            )}
                                        </div>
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
                                    {renderVideoLibrary()}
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
                    loadImagesFromLibrary(1);
                    setUploadDrawerOpen(false);
                }}
            />

            <DialogVideoUploader

                open={uploadVideoDrawerOpen}
                onOpenChange={setUploadVideoDrawerOpen}
                onUpload={(uploadedData: any) => {
                    // Handle uploaded creative data
                    console.log("Uploaded data:", uploadedData);
                    loadVideosFromLibrary(1);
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