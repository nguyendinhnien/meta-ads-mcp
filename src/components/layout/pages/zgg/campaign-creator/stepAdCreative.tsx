"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Edit2Icon, PlusIcon, TrashIcon, ImageIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { DrawerCreative } from "./drawerCreative";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";

// Step 3: Ad Creative
export const AdCreative: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [creativeList, setCreativeList] = useState<any[]>(initialData?.creativeList || []);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingCreative, setEditingCreative] = useState<any>(null);
    const [drawerMode, setDrawerMode] = useState<'add' | 'edit'>('add');

    const searchParams = useSearchParams();
    const adAccountId = searchParams.get("adAccountId") ?? "";
    const workspaceCode = searchParams.get("workspaceCode") ?? "";

    // Store library data by resource_name for efficient lookup
    const [libraryImagesMap, setLibraryImagesMap] = useState<Map<string, string>>(new Map());
    const { getListGGImageAssets } = useApiGGAsset();

    // Function to check if URL is valid
    const isValidUrl = (url: string | null): boolean => {
        if (!url) return false;
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    };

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
    }, [libraryImagesMap, workspaceCode, adAccountId, getListGGImageAssets]);

    // Function to update image URLs in creativeList
    const updateImageUrls = useCallback(() => {
        const updatedCreativeList = creativeList.map(creative => {
            if (!creative.images || !Array.isArray(creative.images)) return creative;

            const updatedImages = creative.images.map((imageData: any) => {
                const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;

                // If URL is not valid, try to fetch from library
                if (!isValidUrl(imageData.url)) {
                    const imageAsset = libraryImagesMap.get(resourceName);
                    if (imageAsset) {
                        return {
                            ...imageData,
                            url: imageAsset
                        };
                    }
                }
                return imageData;
            });

            return {
                ...creative,
                images: updatedImages
            };
        });

        // Only update if there are changes
        const hasChanges = JSON.stringify(updatedCreativeList) !== JSON.stringify(creativeList);
        if (hasChanges) {
            setCreativeList(updatedCreativeList);
            onDataChange({ creativeList: updatedCreativeList });
        }
    }, [creativeList, libraryImagesMap, onDataChange]);

    // Fetch missing images when creativeList changes
    useEffect(() => {
        const allImageResourceNames = creativeList.flatMap(creative =>
            creative.images?.map((img: any) =>
                typeof img === 'string' ? img : img.resource_name
            ).filter(Boolean) || []
        );

        if (allImageResourceNames.length > 0) {
            fetchMissingImages(allImageResourceNames);
        }
    }, [creativeList, fetchMissingImages]);

    // Update image URLs when libraryImagesMap changes
    useEffect(() => {
        updateImageUrls();
    }, [updateImageUrls]);

    // Update creativeList when initialData changes
    useEffect(() => {
        if (initialData?.creativeList) {
            setCreativeList(initialData.creativeList);
        }
    }, [initialData?.creativeList]);

    const handleSubmitCreative = (newData: any) => {
        // Ensure headlines and descriptions have at least 5 items by padding with empty strings
        const processedData = {
            ...newData,
            headlines: Array.isArray(newData.headlines)
                ? [...newData.headlines, ...Array(Math.max(0, 5 - newData.headlines.length)).fill("")]
                : Array(5).fill(""),
            descriptions: Array.isArray(newData.descriptions)
                ? [...newData.descriptions, ...Array(Math.max(0, 5 - newData.descriptions.length)).fill("")]
                : Array(5).fill("")
        };

        if (drawerMode === 'edit' && editingCreative) {
            // Update existing creative
            const updatedList = creativeList.map(item =>
                item.id === editingCreative.id ? processedData : item
            );
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        } else {
            // Add new creative
            const updatedList = [...creativeList, processedData];
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        }
    };

    const handleRemoveCreative = (id: string) => {
        const updatedList = creativeList.filter(item => item.id !== id);
        setCreativeList(updatedList);
        onDataChange({ creativeList: updatedList });
    };

    const handleEditCreative = (creative: any) => {
        setEditingCreative(creative);
        setDrawerMode('edit');
        setDrawerOpen(true);
    };

    const handleOpenDrawerNew = () => {
        setEditingCreative(null);
        setDrawerMode('add');
        setDrawerOpen(true);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
                <Label className={isFieldError("Ad Creative") ? "text-red-500" : ""}>
                    Ad Creative {isFieldError("Ad Creative") && <span className="text-red-500">*</span>}
                </Label>
                <Button variant="outline" onClick={handleOpenDrawerNew}>
                    <PlusIcon className="w-4 h-4" /> Create Creative
                </Button>
            </div>
            {isFieldError("Ad Creative") && (
                <p className="text-sm text-red-500 mb-2">At least one creative configuration is required</p>
            )}
            {isFieldError("Invalid YouTube videos") && (
                <p className="text-sm text-red-500 mb-2">Some YouTube videos are invalid or not accessible. Please check your video selections.</p>
            )}

            {/* Creative Table */}
            <div className="mt-6">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Ad Group Name</TableHead>
                            <TableHead>Headlines</TableHead>
                            <TableHead>Descriptions</TableHead>
                            <TableHead>Images</TableHead>
                            <TableHead>Videos</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {creativeList.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center">No creative configurations added</TableCell>
                            </TableRow>
                        ) : (
                            creativeList.map((item, index) => {
                                const nonEmptyHeadlines = item.headlines?.filter((headline: string) => headline.trim() !== "");
                                const nonEmptyDescriptions = item.descriptions?.filter((description: string) => description.trim() !== "");
                                return (<TableRow key={item.id}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>{item.adGroupName}</TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {nonEmptyHeadlines.slice(0, 2).map((headline: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={headline}>
                                                    {headline}
                                                </div>
                                            ))}
                                            {nonEmptyHeadlines.length > 2 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{nonEmptyHeadlines.length - 2} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {nonEmptyDescriptions.slice(0, 1).map((desc: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={desc}>
                                                    {desc}
                                                </div>
                                            ))}
                                            {nonEmptyDescriptions.length > 1 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{nonEmptyDescriptions.length - 1} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {item.images?.length > 0 ? (
                                                item.images.slice(0, 3).map((imageData: any, imgIndex: number) => {
                                                    // Handle both old and new format
                                                    const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                                                    const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                                                    return (
                                                        <TooltipProvider key={imgIndex}>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                                                        {imageUrl ? (
                                                                            <img
                                                                                src={imageUrl}
                                                                                alt={`Image ${imgIndex + 1}`}
                                                                                className="w-full h-full object-cover"
                                                                                onError={(e) => {
                                                                                    e.currentTarget.style.display = 'none';
                                                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                                                }}
                                                                            />
                                                                        ) : null}
                                                                        <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                                                            <div>
                                                                                <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                                                <span className="text-[8px] leading-none">
                                                                                    {resourceName && resourceName.length > 8 ? resourceName.substring(0, 8) + '...' : resourceName || 'No name'}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top" className="max-w-xs bg-white">
                                                                    <div className="text-center">
                                                                        {imageUrl && (
                                                                            <div className="mt-2">
                                                                                <img
                                                                                    src={imageUrl}
                                                                                    alt={`Preview ${imgIndex + 1}`}
                                                                                    className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    );
                                                })
                                            ) : (
                                                <div className="text-sm text-muted-foreground">No images</div>
                                            )}
                                            {item.images?.length > 3 && (
                                                <div className="w-12 h-12 bg-gray-200 rounded border flex items-center justify-center">
                                                    <span className="text-xs font-medium text-gray-600">
                                                        +{item.images.length - 3}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm">
                                            {item.videos?.length || 0} videos
                                        </div>
                                    </TableCell>
                                    <TableCell className="pl-0">
                                        <div className="flex justify-end items-center gap-3">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleEditCreative(item)}>
                                                            <Edit2Icon className="w-1 h-1" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Edit</TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleRemoveCreative(item.id)}>
                                                            <TrashIcon className="w-1 h-1" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Remove</TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </TableCell>
                                </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <DrawerCreative
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                onSubmit={handleSubmitCreative}
                editData={editingCreative}
                mode={drawerMode}
                externalLibraryImagesMap={libraryImagesMap}
                existingAdGroupNames={creativeList.map(creative => creative.adGroupName)}
            />
        </div>
    );
};
