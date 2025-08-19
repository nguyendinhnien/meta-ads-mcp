"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PlusIcon, TrashIcon, ImageIcon, XIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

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

interface ImageLibraryData {
    currentPage: number;
    totalPages: number;
    pageLimit: number;
    totalRecords: number;
    images: ImageAsset[];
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

    const [formData, setFormData] = useState({
        adGroupName: "",
        headlines: ["", ""],
        descriptions: [""],
        images: [""],
        videos: [""]
    });
    const [errors, setErrors] = useState<string[]>([]);
    const [libraryImages, setLibraryImages] = useState<ImageAsset[]>([]);
    const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);

    const { getListGGImages, isLoading: isLoadingImages } = useApiGGAsset();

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

    const handleImageSelect = (imageUrl: string) => {
        // Check if image is already selected
        if (formData.images.includes(imageUrl)) {
            // If already selected, unselect it
            setFormData(prev => ({
                ...prev,
                images: prev.images.filter(img => img !== imageUrl)
            }));
            toast.success("Image has been removed from selection");
            return;
        }

        // Check if max images limit reached
        if (formData.images.filter(img => img.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 images allowed");
            return;
        }

        // Add the selected image to the images array
        setFormData(prev => ({
            ...prev,
            images: [...prev.images, imageUrl]
        }));
        toast.success("Image has been added to the list");
    };

    const handleRemoveImage = (index: number) => {
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const isImageSelected = (imageUrl: string) => {
        return formData.images.includes(imageUrl);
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
                limit
            });

            if (result.images && result.images.length > 0) {
                setLibraryImages(result.images);
                setCurrentPage(result.currentPage || page);
                setTotalPages(result.totalPages || 0);
                setTotalRecords(result.totalRecords || 0);
                toast.success(`Loaded ${result.images.length} images`);
            } else {
                setLibraryImages([]);
                setCurrentPage(1);
                setTotalPages(0);
                setTotalRecords(0);
                toast.info("No images found");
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



    // Load images when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadImagesFromLibrary(1);
        }
    }, [workspaceCode, adAccountId]);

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
                    <div className="grid grid-cols-4 gap-2 mb-4">
                        {selectedImages.map((imageUrl, index) => (
                            <div key={index} className="relative group">
                                <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                                    <img
                                        src={imageUrl}
                                        alt={`Selected Image ${index + 1}`}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                        }}
                                    />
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
                        ))}
                    </div>
                )}

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => addItem("images")}
                    disabled={selectedImages.length >= 20}
                    className="w-full"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Add Image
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
                                {renderSection("videos", "Videos", "Enter YouTube URL", 0, 20, 500, false, true)}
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

                    {/* Image Library Panel */}
                    <div className="w-2/3 border-l bg-gray-50 flex flex-col h-full">
                        <div className="p-4 border-b bg-white flex-shrink-0">
                            <h3 className="text-lg font-semibold">Image Library</h3>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto min-h-0">
                            <div className="space-y-4">
                                {/* Pagination Controls - Always on top */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between pb-4 border-b">
                                        {/* Left side: Items per page */}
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
                                        </div>

                                        {/* Center: Page status */}
                                        <div className="flex items-center justify-center text-sm font-medium">
                                            Page {currentPage} of {totalPages}
                                        </div>

                                        {/* Right side: Navigation buttons */}
                                        <div className="flex items-center gap-2">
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
                                            const isSelected = isImageSelected(image.url);
                                            return (
                                                <div
                                                    key={image.id || index}
                                                    className={`relative aspect-square bg-gray-100 rounded border cursor-pointer hover:border-blue-500 hover:shadow-md transition-all ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                                                        }`}
                                                    onClick={() => {
                                                        if (image.url) {
                                                            handleImageSelect(image.url);
                                                        } else {
                                                            toast.error("Cannot get image URL");
                                                        }
                                                    }}
                                                    title={`${image.name || 'Image'} - ${image.width}x${image.height}${isSelected ? ' (Selected)' : ''}`}
                                                >
                                                    {image.url ? (
                                                        <img
                                                            src={image.url}
                                                            alt={image.name || `Image ${index + 1}`}
                                                            className="w-full h-full object-cover rounded"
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
                </div>
            </DialogContent>

        </Dialog>
    );
}; 