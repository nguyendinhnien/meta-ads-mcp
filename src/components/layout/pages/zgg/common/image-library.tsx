"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ImageIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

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

interface ImageLibraryProps {
    workspaceCode: string;
    adAccountId: string;
    selectedImages: string[];
    onImageSelect: (image: ImageAsset) => void;
    onUploadClick: () => void;
    maxImages?: number;
    onImageDataUpdate?: (images: ImageAsset[]) => void;
}

export const ImageLibrary: React.FC<ImageLibraryProps> = ({
    workspaceCode,
    adAccountId,
    selectedImages,
    onImageSelect,
    onUploadClick,
    maxImages = 20,
    onImageDataUpdate
}) => {
    const [libraryImages, setLibraryImages] = useState<ImageAsset[]>([]);
    const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);
    const [aspectRatio, setAspectRatio] = useState("all");

    const { getListGGImages } = useApiGGAsset();

    const isImageSelected = (resourceName: string) => {
        return selectedImages.includes(resourceName);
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
                // Notify parent component about image data
                if (onImageDataUpdate) {
                    onImageDataUpdate(result.images);
                }
            } else {
                setLibraryImages([]);
                setCurrentPage(1);
                setTotalPages(0);
                setTotalRecords(0);
                if (onImageDataUpdate) {
                    onImageDataUpdate([]);
                }
            }
        } catch (error) {
            setLibraryImages([]);
            setCurrentPage(1);
            setTotalPages(0);
            setTotalRecords(0);
            if (onImageDataUpdate) {
                onImageDataUpdate([]);
            }
            toast.error("Cannot load image list");
        } finally {
            setIsLoadingLibrary(false);
        }
    };

    const loadImagesFromLibrary = async (page: number = 1) => {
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
        loadImagesFromLibraryWithLimit(1, newLimit);
    };

    const handleAspectRatioChange = (newAspectRatio: string) => {
        setAspectRatio(newAspectRatio);
        setCurrentPage(1);
        loadImagesFromLibrary(1);
    };

    const handleImageClick = (image: ImageAsset) => {
        if (image.resource_name) {
            onImageSelect(image);
        } else {
            toast.error("Cannot get image resource name");
        }
    };

    // Load images when component mounts or when dependencies change
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadImagesFromLibrary(1);
        }
    }, [workspaceCode, adAccountId]);

    return (
        <div className="space-y-4">
            {/* Pagination Controls */}
            {totalPages >= 0 && (
                <div className="flex items-center justify-between pb-4 border-b">
                    {/* Left side: Filters and Upload */}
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

                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={onUploadClick}
                        >
                            Upload
                        </Button>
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
                                onClick={() => handleImageClick(image)}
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

            {/* Loading state */}
            {isLoadingLibrary && (
                <div className="text-center py-8 text-gray-500">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                    <p>Loading images...</p>
                </div>
            )}
        </div>
    );
};
