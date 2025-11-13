"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { MultiSelect } from "@/components/ui/multi-select";
import { FiUpload, FiGrid, FiList, FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiCheck, FiUser, FiUsers, FiMoreVertical, FiMoreHorizontal, FiPlus, FiRefreshCw, FiShare, FiTrash2, FiDownload } from "react-icons/fi";
import { useSearchParams } from "next/navigation";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useKeys } from "@/providers/keys-provider";
import { toast } from "sonner";
import { DialogImageUploader } from "./dialogImageUploader";
import { GoogleMediaTagData, ImageLibraryData } from "@/lib/types-gg";
import { GameSelector } from "@/components/custom/game-selector";
import { Input } from "@/components/ui/input";
import { DialogTagManage } from "./dialogTagManage";
import { Gamepad2Icon, CheckIcon, TagIcon } from "lucide-react";

interface ImageLibraryProps {
    workspaceCode?: string;
    adAccountId?: string;
    selectedImages?: string[];
    onImageSelect?: (image: ImageLibraryData) => void;
    onUploadClick?: () => void;
    maxImages?: number;
    onImageDataUpdate?: (images: ImageLibraryData[]) => void;
    isSelectionMode?: boolean;
}

export const ImageLibrary = ({
    workspaceCode: propWorkspaceCode,
    adAccountId: propAdAccountId,
    selectedImages = [],
    onImageSelect,
    onUploadClick,
    maxImages = 20,
    onImageDataUpdate,
    isSelectionMode = false
}: ImageLibraryProps = {}) => {
    const searchParams = useSearchParams();
    const adAccountId = propAdAccountId || (searchParams.get("adAccountId") ?? "");
    const workspaceCode = propWorkspaceCode || (searchParams.get("workspaceCode") ?? "");

    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [libraryImages, setLibraryImages] = useState<ImageLibraryData[]>([]);
    const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);
    const [aspectRatio, setAspectRatio] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
    const [selectedGameId, setSelectedGameId] = useState("");
    const [selectedGameName, setSelectedGameName] = useState("");
    const [authorFilter, setAuthorFilter] = useState("all");
    const [tagManagementOpen, setTagManagementOpen] = useState(false);
    const [selectedImageForTags, setSelectedImageForTags] = useState<ImageLibraryData | null>(null);
    const [availableTags, setAvailableTags] = useState<GoogleMediaTagData[]>([]);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [isLoadingTags, setIsLoadingTags] = useState(false);

    const { getListGGImages, updateGGImage, uploadGGImage, getListGGMediaTags, cloneGGImage } = useApiGGAsset();
    const { keys } = useKeys();

    // Filter games based on user permissions and workspace management
    const userInfo = keys.userInfo;
    const workspace = keys.workspace;
    const games = keys.games;

    const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];
    const filteredGames = useMemo(() => {
        if (
            Array.isArray(games) &&
            Array.isArray(workspace?.manageGames) &&
            Array.isArray(userManageGames)
        ) {
            return games.filter(
                (game: any) =>
                    workspace.manageGames.includes(game.appNameID) &&
                    userManageGames.includes(game.appNameID)
            );
        }
        return [];
    }, [games, workspace?.manageGames, userManageGames]);

    // Helper function to check if image is synchronized with current account
    const isImageSynchronized = (image: ImageLibraryData) => {
        return image.accounts.some(account => account.accountId === adAccountId);
    };

    // Helper function to check if author is current user
    const isCurrentUserAuthor = (image: ImageLibraryData) => {
        return keys.userInfo?.username === image.author;
    };

    const isImageSavedToLibrary = (image: ImageLibraryData) => {
        return image.replication !== null && image.replication.status === 'active';
    };

    // Helper function to check if image is selected
    const isImageSelected = (image: ImageLibraryData) => {
        // Find the account that matches current adAccountId
        const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            return false;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        return selectedImages.includes(resourceName);
    };

    // Handle image selection
    const handleImageClick = (image: ImageLibraryData) => {
        if (onImageSelect) {
            onImageSelect(image);
        }
    };

    // Helper function to fetch image from URL and convert to File
    const fetchImageFromUrl = async (url: string, fileName: string): Promise<File> => {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch image: ${response.statusText}`);
            }

            const blob = await response.blob();
            const file = new File([blob], fileName, { type: blob.type });
            return file;
        } catch (error) {
            console.error("Error fetching image from URL:", error);
            throw new Error("Failed to fetch image from URL");
        }
    };

    // Handle sync action
    const handleSync = async (image: ImageLibraryData) => {
        try {
            if (!workspaceCode.trim() || !adAccountId.trim()) {
                toast.error("Missing workspace code or ad account ID");
                return;
            }

            // Get the first account URL (assuming it's the main image URL)
            const imageUrl = image.accounts[0]?.url;
            if (!imageUrl) {
                toast.error("No image URL available for sync");
                return;
            }

            // Show loading toast
            const loadingToast = toast.loading("Syncing image...");

            try {
                // Fetch image from URL and convert to File
                const imageFile = await fetchImageFromUrl(imageUrl, image.fileName || `image_${image.id}.jpg`);

                // Upload the image using the same API as dialogImageUploader
                const result = await uploadGGImage(workspaceCode, adAccountId, image.gameId.toString(), image.tags, imageFile);

                if (result.result === "success") {
                    toast.success("Image synced successfully!");

                    // Refresh the image library to show updated sync status
                    loadImagesFromLibrary(currentPage, undefined, undefined, selectedGameId, authorFilter);
                } else {
                    throw new Error(result.message || "Sync failed");
                }
            } catch (error) {
                console.error("Error syncing image:", error);
                toast.error(error instanceof Error ? error.message : "Failed to sync image");
            } finally {
                // Dismiss loading toast
                toast.dismiss(loadingToast);
            }
        } catch (error) {
            console.error("Error in handleSync:", error);
            toast.error("Failed to sync image");
        }
    };

    const handleDelete = async (image: ImageLibraryData) => {
        try {
            console.log("Deleting image:", image);

            const response = await updateGGImage(image.id, image.tags, undefined, "inactive");
            console.log("Response:", response);

            if (response.result === "error") {
                toast.error(String(response.message) || "Failed to delete image");
                return;
            }

            // Remove the image in the library
            setLibraryImages(prevImages =>
                prevImages.filter(img =>
                    img.id !== image.id
                )
            );

            toast.success("Image deleted successfully!");
        } catch (error) {
            console.error("Error in handleDelete:", error);
            toast.error("Failed to delete image");
        }
    };

    const handleShare = async (image: ImageLibraryData) => {
        try {
            const newShareStatus = !image.shared;
            console.log(`${newShareStatus ? 'Sharing' : 'Unsharing'} image:`, image);

            const response = await updateGGImage(image.id, image.tags, newShareStatus ? 1 : 0);
            console.log("Response:", response);

            if (response.result === "error") {
                toast.error(String(response.message) || `Failed to ${newShareStatus ? 'share' : 'unshare'} image`);
                return;
            }

            // Update the image in the library
            setLibraryImages(prevImages =>
                prevImages.map(img =>
                    img.id === image.id
                        ? { ...img, shared: newShareStatus }
                        : img
                )
            );

            toast.success(`Image ${newShareStatus ? 'shared' : 'unshared'} successfully!`);
        } catch (error) {
            console.error("Error sharing/unsharing image:", error);
            toast.error(`Failed to ${image.shared ? 'unshare' : 'share'} image`);
        }
    };

    const handleSaveToLibrary = async (image: ImageLibraryData) => {
        try {
            if (!workspaceCode.trim() || !adAccountId.trim()) {
                toast.error("Missing workspace code or ad account ID");
                return;
            }

            // Show loading toast
            const loadingToast = toast.loading("Saving image to library...");

            try {
                // Clone the image to user's personal library
                const result = await cloneGGImage(workspaceCode, adAccountId, image.id);

                if (result.result === "success") {
                    toast.success("Image saved to library successfully!");

                    // Refresh the image library
                    loadImagesFromLibrary(currentPage, undefined, undefined, selectedGameId, authorFilter);
                } else {
                    throw new Error(result.message || "Save failed");
                }
            } catch (error) {
                console.error("Error saving image to library:", error);
                toast.error(error instanceof Error ? error.message : "Failed to save image to library");
            } finally {
                // Dismiss loading toast
                toast.dismiss(loadingToast);
            }
        } catch (error) {
            console.error("Error in handleSaveToLibrary:", error);
            toast.error("Failed to save image to library");
        }
    };

    const handleOpenCreateTagModal = (image: ImageLibraryData) => {
        setSelectedImageForTags(image);
        setTagManagementOpen(true);
    };

    const handleSaveTags = async (imageId: string, tags: string[]) => {
        try {
            // TODO: Implement API call to save tags
            console.log("Saving tags for image:", imageId, "Tags:", tags);

            // Update the image in the library
            setLibraryImages(prevImages =>
                prevImages.map(img =>
                    img.id === imageId
                        ? { ...img, tags: tags }
                        : img
                )
            );

            // Reload tags to get updated list
            loadTags();
        } catch (error) {
            throw error;
        }
    };

    // Handler to add tag to filter when clicked
    const handleTagClick = (tag: string) => {
        if (!selectedTags.includes(tag)) {
            setSelectedTags([...selectedTags, tag]);
            setCurrentPage(1);
        }
    };

    // Component to display tags with tooltip
    const TagsDisplay = ({ tags, maxVisibleTags = 2 }: { tags: string[], maxVisibleTags?: number }) => {
        const visibleTags = tags.slice(0, maxVisibleTags);
        const remainingTags = tags.slice(maxVisibleTags);

        if (tags.length === 0) {
            return null;
        }

        return (
            <div className="flex flex-wrap gap-1 mt-2">
                {visibleTags.map((tag, index) => (
                    <span
                        key={index}
                        onClick={() => handleTagClick(tag)}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 cursor-pointer hover:bg-blue-200 transition-colors"
                        title="Click to filter by this tag"
                    >
                        {tag}
                    </span>
                ))}
                {remainingTags.length > 0 && (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 rounded-full bg-gray-100 hover:bg-gray-200"
                                >
                                    <FiMoreHorizontal className="h-3 w-3" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <div className="max-w-xs">
                                    <p className="font-medium mb-1">All tags:</p>
                                    <div className="flex flex-wrap gap-1">
                                        {tags.map((tag, index) => (
                                            <span
                                                key={index}
                                                onClick={() => handleTagClick(tag)}
                                                className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 cursor-pointer hover:bg-blue-200 transition-colors"
                                                title="Click to filter by this tag"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )}
            </div>
        );
    };

    // Handler functions for game selection
    const handleChangeGame = (gameId: string) => {
        setSelectedGameId(gameId);
        setCurrentPage(1);
        // Use the gameId parameter directly instead of relying on state
        loadImagesFromLibrary(1, undefined, undefined, gameId, authorFilter);
    };

    const handleChangeGameName = (gameName: string) => {
        setSelectedGameName(gameName);
    };

    const handleAuthorFilterChange = (newAuthorFilter: string) => {
        setAuthorFilter(newAuthorFilter);
        setCurrentPage(1);
        loadImagesFromLibrary(1, undefined, undefined, selectedGameId, newAuthorFilter);
    };

    const handleTagFilterChange = (newTags: string[]) => {
        // console.log("New tags:", newTags);
        setSelectedTags(newTags);
        setCurrentPage(1);
        // loadImagesFromLibrary(1, undefined, undefined, selectedGameId, authorFilter, newTags);
    };

    const loadTags = async () => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            return;
        }

        setIsLoadingTags(true);
        try {
            const tags = await getListGGMediaTags({
                workspaceCode,
                adAccountId,
                type: 'image'
            });
            setAvailableTags(tags);
        } catch (error) {
            console.error("Error loading tags:", error);
            setAvailableTags([]);
        } finally {
            setIsLoadingTags(false);
        }
    };

    const loadImagesFromLibrary = async (page: number = 1, customAspectRatio?: string, customSearch?: string, gameId?: string, customAuthorFilter?: string, customTags?: string[]) => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            toast.error("Missing workspace code or ad account ID");
            return;
        }

        setIsLoadingLibrary(true);
        try {
            // Use the provided gameId parameter, fallback to selectedGameId state
            const currentGameId = gameId !== undefined ? gameId : selectedGameId;

            // Get tag names from selected tag IDs
            const selectedTagNames = customTags !== undefined ? customTags : selectedTags;
            // console.log("selectedTags:", selectedTags);
            // console.log("customTags:", customTags);
            // console.log("selectedTagNames:", selectedTagNames);
            const result = await getListGGImages({
                workspaceCode,
                adAccountId,
                page,
                limit: pageLimit,
                aspectRatio: customAspectRatio || aspectRatio,
                search: customSearch !== undefined ? customSearch : (searchTerm || undefined),
                tags: customTags !== undefined ? customTags : selectedTagNames,
                gameId: currentGameId,
                author: customAuthorFilter || authorFilter
            });

            if (result.images && result.images.length > 0) {
                // Filter images by author
                const currentAuthorFilter = customAuthorFilter !== undefined ? customAuthorFilter : authorFilter;
                let filteredImages = result.images;

                if (currentAuthorFilter === "personal") {
                    filteredImages = result.images.filter((image: ImageLibraryData) => image.author === userInfo?.username);
                } else if (currentAuthorFilter === "others") {
                    filteredImages = result.images.filter((image: ImageLibraryData) => image.author !== userInfo?.username);
                }

                setLibraryImages(filteredImages);
                setCurrentPage(result.currentPage || page);
                setTotalPages(result.totalPages || 0);
                setTotalRecords(result.totalRecords || 0);

                // Notify parent component about image data
                if (onImageDataUpdate) {
                    onImageDataUpdate(filteredImages);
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
            toast.error("Cannot load image list");
        } finally {
            setIsLoadingLibrary(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            loadImagesFromLibrary(newPage, undefined, undefined, selectedGameId, authorFilter);
        }
    };

    const handleLimitChange = (newLimit: number) => {
        setPageLimit(newLimit);
        setCurrentPage(1);
        loadImagesFromLibrary(1, undefined, undefined, selectedGameId, authorFilter);
    };

    const handleAspectRatioChange = (newAspectRatio: string) => {
        setAspectRatio(newAspectRatio);
        setCurrentPage(1);
        loadImagesFromLibrary(1, newAspectRatio, undefined, selectedGameId, authorFilter);
    };

    const handleSearch = () => {
        setSearchTerm(searchQuery);
        setCurrentPage(1);
        loadImagesFromLibrary(1, undefined, searchQuery, selectedGameId, authorFilter);
    };

    const handleSearchKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    const handleUpload = (data: any) => {
        // Handle upload logic here
        console.log("Upload data:", data);
        toast.success("Images uploaded successfully!");
        setUploadDialogOpen(false);
        // Refresh tags and image library
        loadTags();
        loadImagesFromLibrary(1, undefined, undefined, selectedGameId, authorFilter);
    };

    // Load tags when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadTags();
        }
    }, [workspaceCode, adAccountId]);

    // Load images when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadImagesFromLibrary(1, undefined, undefined, selectedGameId, authorFilter);
        }
    }, [workspaceCode, adAccountId, selectedGameId, authorFilter, selectedTags]);

    // Sort tags: selected tags first, then unselected tags. Within each group, sort by totalImages descending
    const sortedTagOptions = useMemo(() => {
        const allOptions = availableTags.map(tag => ({
            label: tag.tag,
            value: tag.tag,
            totalImages: tag.totalImages || 0
        }));
        return allOptions.sort((a, b) => {
            const aSelected = selectedTags.includes(a.value);
            const bSelected = selectedTags.includes(b.value);

            // First, sort by selection status: selected tags first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Within the same selection status, sort by totalImages descending
            return b.totalImages - a.totalImages;
        });
    }, [availableTags, selectedTags]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                    <GameSelector
                        games={filteredGames}
                        handleChangeGame={handleChangeGame}
                        handleChangeGameName={handleChangeGameName}
                        defaultGameId={selectedGameId}
                    />
                    <Input
                        placeholder="Search images..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={handleSearchKeyPress}
                        className=" w-50"
                    />
                    <MultiSelect
                        options={sortedTagOptions}
                        values={selectedTags.map(String)}
                        onChange={handleTagFilterChange}
                        placeholder={isLoadingTags ? "Loading tags..." : "Select tags"}
                        className="w-75"
                        showAsTags={true}
                        maxDisplayItems={2}
                        optionRender={({ option, checked }) => {
                            const tagData = availableTags.find(t => t.tag === option.value);
                            return (
                                <>
                                    <TagIcon className="h-3 w-3 mr-1" /><span className="flex-1">{option.label}</span>
                                    {tagData && (
                                        <span className="text-xs text-muted-foreground mr-2">
                                            {tagData.totalImages >= 100 ? '99+' : tagData.totalImages} images
                                        </span>
                                    )}
                                    {/* {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />} */}
                                </>
                            );
                        }}
                    />
                    <Select value={aspectRatio} onValueChange={handleAspectRatioChange}>
                        <SelectTrigger className="w-45">
                            <SelectValue placeholder="Aspect Ratio" />
                        </SelectTrigger>
                        <SelectContent className="w-45">
                            <SelectItem value="all">All ratios</SelectItem>
                            <SelectItem value="1:1">Square (1:1)</SelectItem>
                            <SelectItem value="1.91:1">Landscape (1.91:1)</SelectItem>
                            <SelectItem value="4:5">Portrait (4:5)</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={authorFilter} onValueChange={handleAuthorFilterChange}>
                        <SelectTrigger className="w-30">
                            <SelectValue placeholder="Author" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All authors</SelectItem>
                            <SelectItem value="personal">Personal</SelectItem>
                            <SelectItem value="others">Shared</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={pageLimit.toString()} onValueChange={(value) => handleLimitChange(Number(value))}>
                        <SelectTrigger className="w-30">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="w-30">
                            <SelectItem value="10">10/page</SelectItem>
                            <SelectItem value="20">20/page</SelectItem>
                            <SelectItem value="50">50/page</SelectItem>
                            <SelectItem value="100">100/page</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant={viewMode === 'grid' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                    >
                        <FiGrid className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'list' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                    >
                        <FiList className="h-4 w-4" />
                    </Button>
                    <Button onClick={onUploadClick || (() => setUploadDialogOpen(true))}>
                        <FiUpload className="h-4 w-4 mr-2" />
                        Upload
                    </Button>
                </div>
            </div>

            {isLoadingLibrary ? (
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
                        <p className="text-gray-500">Loading images...</p>
                    </div>
                </div>
            ) : libraryImages.length > 0 ? (
                <>
                    {viewMode === 'grid' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                            {libraryImages.map((image) => {
                                const isSelected = isImageSelected(image);
                                return (
                                    <Card
                                        key={image.id}
                                        className={`overflow-hidden hover:shadow-lg transition-shadow ${isSelectionMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                                        onClick={isSelectionMode ? () => handleImageClick(image) : undefined}
                                    >
                                        <div className="aspect-square bg-gray-200 flex items-center justify-center overflow-hidden relative">
                                            {image.accounts[0].url ? (
                                                <img
                                                    src={image.accounts[0].url}
                                                    alt={image.fileName || `Image ${image.id}`}
                                                    className="w-full h-full object-contain"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}

                                            {/* Author icon positioned at top right corner of the image container */}
                                            {!isCurrentUserAuthor(image) && (
                                                <div className="absolute top-2 right-2 z-10 bg-primary px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
                                                    <FiUsers className="h-3 w-3 text-white flex-shrink-0" />
                                                    <span className="text-xs text-white truncate max-w-20">{image.author}</span>
                                                </div>
                                            )}

                                            <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${image.accounts[0].url ? 'hidden' : ''}`}>
                                                <div>
                                                    <div className="text-gray-400 mb-1">No Preview</div>
                                                </div>
                                            </div>

                                            {/* Selection indicator */}
                                            {isSelectionMode && isSelected && (
                                                <div className="absolute bottom-1 right-1 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                                                    <span className="text-xs">✓</span>
                                                </div>
                                            )}
                                        </div>
                                        <CardContent className="p-3">
                                            <div className="flex items-center justify-between">
                                                <div className="text-sm font-medium truncate flex-1">{image.fileName || `image_${image.id}.jpg`}</div>
                                                <div className="flex items-center space-x-1">
                                                    {isImageSynchronized(image) && (
                                                        <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0" />
                                                    )}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                                                <FiMoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem onClick={() => handleSync(image)} disabled={isImageSynchronized(image)}>
                                                                <FiRefreshCw className="h-4 w-4 mr-2" />
                                                                {isImageSynchronized(image) ? "Synced" : "Sync"}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleOpenCreateTagModal(image)} disabled={!isCurrentUserAuthor(image)}>
                                                                <FiPlus className="h-4 w-4" />
                                                                Manage tag
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleShare(image)} disabled={!isCurrentUserAuthor(image)}>
                                                                <FiShare className="h-4 w-4" />
                                                                {image.shared ? "Unshare" : "Share"}
                                                            </DropdownMenuItem>
                                                            {!isCurrentUserAuthor(image) && !isImageSavedToLibrary(image) && (
                                                                <DropdownMenuItem onClick={() => handleSaveToLibrary(image)}>
                                                                    <FiDownload className="h-4 w-4 mr-2" />
                                                                    Save to library
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={() => handleDelete(image)} className="text-red-600 hover:text-red-700 hover:bg-red-50" disabled={!isCurrentUserAuthor(image)}>
                                                                <FiTrash2 className="h-4 w-4 text-red-600" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>
                                            {/* <div className="text-xs text-gray-500">
                                            {image.size > 1024 * 1024 ?
                                                `${(image.size / 1024 / 1024).toFixed(1)} MB ` :
                                                `${(image.size / 1024).toFixed(1)} KB `}
                                            • {image.width}x{image.height}
                                        </div> */}
                                            <div className="flex items-center justify-between mt-2">
                                                <div className="flex items-center text-xs text-gray-500">
                                                    <Gamepad2Icon className="h-3 w-3 mr-1" />
                                                    <span className="truncate">
                                                        {(() => {
                                                            const gameNames = image.gameId.split(",").map((gameId: string) => filteredGames.find((game: any) => game.appNameID === gameId)?.appName).filter(Boolean);
                                                            return gameNames.length > 3
                                                                ? gameNames.slice(0, 3).join(" • ") + " ..."
                                                                : gameNames.join(" • ");
                                                        })()}
                                                    </span>
                                                </div>
                                            </div>
                                            {isCurrentUserAuthor(image) && <TagsDisplay tags={image.tags} />}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {libraryImages.map((image) => {
                                const isSelected = isImageSelected(image);
                                return (
                                    <Card
                                        key={image.id}
                                        className={`hover:shadow-lg transition-shadow ${isSelectionMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                                        onClick={isSelectionMode ? () => handleImageClick(image) : undefined}
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex items-center space-x-4">
                                                <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
                                                    {image.accounts[0].url ? (
                                                        <img
                                                            src={image.accounts[0].url}
                                                            alt={image.fileName || `Image ${image.id}`}
                                                            className="w-full h-full object-contain"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                                e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                            }}
                                                        />
                                                    ) : null}
                                                    <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${image.accounts[0].url ? 'hidden' : ''}`}>
                                                        <div>No Preview</div>
                                                    </div>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between">
                                                        <div className="text-sm font-medium truncate">{image.fileName || `image_${image.id}.jpg`}</div>
                                                        <div className="flex items-center space-x-1">
                                                            {isImageSynchronized(image) && (
                                                                <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0" />
                                                            )}
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                                                        <FiMoreVertical className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem onClick={() => handleSync(image)} disabled={isImageSynchronized(image)}>
                                                                        <FiRefreshCw className="h-4 w-4 mr-2" />
                                                                        Sync
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleOpenCreateTagModal(image)} disabled={!isCurrentUserAuthor(image)}>
                                                                        <FiPlus className="h-4 w-4" />
                                                                        Manage tag
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleShare(image)} disabled={!isCurrentUserAuthor(image)}>
                                                                        <FiShare className="h-4 w-4" />
                                                                        {image.shared ? "Unshare" : "Share"}
                                                                    </DropdownMenuItem>
                                                                    {!isCurrentUserAuthor(image) && !isImageSavedToLibrary(image) && (
                                                                        <DropdownMenuItem onClick={() => handleSaveToLibrary(image)}>
                                                                            <FiDownload className="h-4 w-4 mr-2" />
                                                                            Save to library
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem onClick={() => handleDelete(image)} className="text-red-600 hover:text-red-700 hover:bg-red-50" disabled={!isCurrentUserAuthor(image)}>
                                                                        <FiTrash2 className="h-4 w-4 text-red-600" />
                                                                        Delete
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {(image.size / 1024 / 1024).toFixed(1)} MB • {image.width}x{image.height} • {image.mimeType}
                                                    </div>
                                                    <div className="flex items-center text-xs text-gray-500 mt-1">
                                                        {isCurrentUserAuthor(image) ? (
                                                            <FiUser className="h-3 w-3 mr-1" />
                                                        ) : (
                                                            <FiUsers className="h-3 w-3 mr-1" />
                                                        )}
                                                        <span className="truncate">{image.author}</span>
                                                        <span className="ml-2">|</span>
                                                        <Gamepad2Icon className="h-3 w-3 mr-1 ml-2" /> <span className="truncate">{image.gameId.split(",").map((gameId: string) => filteredGames.find((game: any) => game.appNameID === gameId)?.appName).join(" • ")}</span>
                                                    </div>
                                                    {isCurrentUserAuthor(image) && <TagsDisplay tags={image.tags} maxVisibleTags={5} />}
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-6">
                            <div className="text-sm text-gray-500">
                                Showing {((currentPage - 1) * pageLimit) + 1} to {Math.min(currentPage * pageLimit, totalRecords)} of {totalRecords} results
                            </div>
                            <div className="flex items-center space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(1)}
                                    disabled={currentPage === 1}
                                >
                                    <FiChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={currentPage === 1}
                                >
                                    <FiChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="text-sm text-gray-500 px-2">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                >
                                    <FiChevronRight className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePageChange(totalPages)}
                                    disabled={currentPage === totalPages}
                                >
                                    <FiChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center text-gray-500 py-12">
                    <div className="text-gray-400 mb-2">No images found</div>
                    <p className="text-sm">Try adjusting your search or filters</p>
                </div>
            )}

            <DialogImageUploader
                open={uploadDialogOpen}
                onOpenChange={setUploadDialogOpen}
                onUpload={handleUpload}
            />

            {/* Tag Management Dialog */}
            <DialogTagManage
                open={tagManagementOpen}
                onOpenChange={setTagManagementOpen}
                type="image"
                id={selectedImageForTags?.id || ""}
                currentTags={selectedImageForTags?.tags || []}
                fileName={selectedImageForTags?.fileName}
                availableTags={availableTags}
                onSaveTags={handleSaveTags}
            />
        </div>
    );
}; 