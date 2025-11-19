"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { MultiSelect } from "@/components/ui/multi-select";
import { DialogTagManage } from "./dialogTagManage";
import { FiUpload, FiGrid, FiList, FiPlay, FiClock, FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiCheck, FiUser, FiUsers, FiMoreVertical, FiMoreHorizontal, FiRefreshCw, FiPlus, FiShare, FiTrash2, FiDownload } from "react-icons/fi";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";
import { DialogVideoUploader } from "./dialogVideoUploader";
import { toast } from "sonner";
import { GameSelector } from "@/components/custom/game-selector";
import { GoogleMediaTagData, YoutubeVideoAccountData, YoutubeVideoLibraryData } from "@/lib/types-gg";
import { Gamepad2Icon, CheckIcon, TagIcon } from "lucide-react";

interface YouTubeVideoAsset {
    id: string;
    resource_name: string;
    youtube_video_id: string;
    youtube_video_title: string;
    author: string;
    gameId: string;
    gameName: string;
    tags: string[];
    duration: number;
    thumbnailUrl: string;
    accounts: Array<{
        accountId: string;
        assetId: string;
        url: string;
    }>;
}

interface VideoLibraryProps {
    workspaceCode?: string;
    adAccountId?: string;
    selectedVideos?: string[];
    onVideoSelect?: (video: YoutubeVideoLibraryData) => void;
    onUploadClick?: () => void;
    maxVideos?: number;
    onVideoDataUpdate?: (videos: YoutubeVideoLibraryData[]) => void;
    isSelectionMode?: boolean;
}

export const VideoLibrary = ({
    workspaceCode: propWorkspaceCode,
    adAccountId: propAdAccountId,
    selectedVideos = [],
    onVideoSelect,
    onUploadClick,
    maxVideos = 20,
    onVideoDataUpdate,
    isSelectionMode = false
}: VideoLibraryProps = {}) => {
    const searchParams = useSearchParams();
    const adAccountId = propAdAccountId || (searchParams.get("adAccountId") ?? "");
    const workspaceCode = propWorkspaceCode || (searchParams.get("workspaceCode") ?? "");

    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

    // Video library state
    const [libraryVideos, setLibraryVideos] = useState<YoutubeVideoLibraryData[]>([]);
    const [isLoadingVideos, setIsLoadingVideos] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);
    const [selectedGameId, setSelectedGameId] = useState("");
    const [selectedGameName, setSelectedGameName] = useState("");
    const [authorFilter, setAuthorFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    // Video preview state
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    // Tag management state
    const [tagManagementOpen, setTagManagementOpen] = useState(false);
    const [selectedVideoForTags, setSelectedVideoForTags] = useState<YoutubeVideoLibraryData | null>(null);
    const [availableTags, setAvailableTags] = useState<GoogleMediaTagData[]>([]);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [isLoadingTags, setIsLoadingTags] = useState(false);

    const { getListGGYoutubeVideos, updateGGVideo, syncGGVideo, getListGGMediaTags, cloneGGVideo } = useApiGGAsset();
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

    // Helper function to check if video is synchronized with current account
    const isVideoSynchronized = (video: YoutubeVideoLibraryData) => {
        return video.accounts.some(account => account.accountId === adAccountId);
    };

    // Helper function to check if author is current user
    const isCurrentUserAuthor = (video: YoutubeVideoLibraryData) => {
        return keys.userInfo?.username === video.author;
    };

    // Helper function to check if video is selected
    const isVideoSelected = (video: YoutubeVideoLibraryData) => {
        // Find the account that matches current adAccountId
        const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            return false;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        return selectedVideos.includes(resourceName);
    };

    // Handle video selection
    const handleVideoClick = (video: YoutubeVideoLibraryData) => {
        if (onVideoSelect) {
            onVideoSelect(video);
        }
    };

    // Handle sync action
    const handleSync = async (video: YoutubeVideoLibraryData) => {
        // Show loading toast
        const loadingToast = toast.loading("Syncing image...");
        try {
            console.log("Syncing video:", video);

            const response = await syncGGVideo(workspaceCode, adAccountId, video.id);

            if (response.result === "error") {
                toast.error(String(response.message) || "Failed to sync video");
                return;
            }

            // Update the video in the library to reflect sync status
            setLibraryVideos(prevVideos =>
                prevVideos.map(vid =>
                    vid.id === video.id
                        ? {
                            ...vid, accounts: [
                                ...vid.accounts, { id: response.data?.id || '', accountId: adAccountId, assetId: response.data?.assetId || '', videoId: video.youtubeVideoId, videoMd5: video.md5 }]
                        }
                        : vid
                )
            );

            toast.success("Video synced successfully!");
        } catch (error) {
            console.error("Error syncing video:", error);
            toast.error("Failed to sync video");
        } finally {
            // Dismiss loading toast
            toast.dismiss(loadingToast);
        }
    };

    const handleShare = async (video: YoutubeVideoLibraryData) => {
        try {
            const newShareStatus = !video.shared;
            console.log(`${newShareStatus ? 'Sharing' : 'Unsharing'} video:`, video);

            const response = await updateGGVideo(video.id, video.tags, newShareStatus ? 1 : 0);
            console.log("Response:", response);

            if (response.result === "error") {
                toast.error(String(response.message) || `Failed to ${newShareStatus ? 'share' : 'unshare'} video`);
                return;
            }

            // Update the video in the library
            setLibraryVideos(prevVideos =>
                prevVideos.map(vid =>
                    vid.id === video.id
                        ? { ...vid, shared: newShareStatus }
                        : vid
                )
            );

            toast.success(`Video ${newShareStatus ? 'shared' : 'unshared'} successfully!`);
        } catch (error) {
            console.error("Error sharing/unsharing video:", error);
            toast.error(`Failed to ${video.shared ? 'unshare' : 'share'} video`);
        }
    };

    const handleSaveToLibrary = async (video: YoutubeVideoLibraryData) => {
        try {
            if (!workspaceCode.trim() || !adAccountId.trim()) {
                toast.error("Missing workspace code or ad account ID");
                return;
            }

            // Show loading toast
            const loadingToast = toast.loading("Saving video to library...");

            try {
                // Clone the video to user's personal library
                const result = await cloneGGVideo(workspaceCode, adAccountId, video.id);

                if (result.result === "success") {
                    toast.success("Video saved to library successfully!");

                    // Refresh the video library
                    loadVideosFromLibrary(currentPage, undefined, selectedGameId, authorFilter);
                } else {
                    throw new Error(result.message || "Save failed");
                }
            } catch (error) {
                console.error("Error saving video to library:", error);
                toast.error(error instanceof Error ? error.message : "Failed to save video to library");
            } finally {
                // Dismiss loading toast
                toast.dismiss(loadingToast);
            }
        } catch (error) {
            console.error("Error in handleSaveToLibrary:", error);
            toast.error("Failed to save video to library");
        }
    };

    const handleDelete = async (video: YoutubeVideoLibraryData) => {
        try {
            console.log("Deleting video:", video);

            const response = await updateGGVideo(video.id, video.tags, undefined, "inactive");
            console.log("Response:", response);

            if (response.result === "error") {
                toast.error(String(response.message) || "Failed to delete video");
                return;
            }

            // Remove the video from the library
            setLibraryVideos(prevVideos =>
                prevVideos.filter(vid =>
                    vid.id !== video.id
                )
            );

            toast.success("Video deleted successfully!");
        } catch (error) {
            console.error("Error in handleDelete:", error);
            toast.error("Failed to delete video");
        }
    };

    // Handle open tag management modal
    const handleOpenCreateTagModal = (video: YoutubeVideoLibraryData) => {
        setSelectedVideoForTags(video);
        setTagManagementOpen(true);
    };

    // Handle save tags
    const handleSaveTags = async (videoId: string, tags: string[]) => {
        try {
            // Call API to update video tags
            const response = await updateGGVideo(videoId, tags);
            if (response.result === "error") {
                toast.error(String(response.message) || "Failed to update tags");
                return;
            }

            // Update the video in the library
            setLibraryVideos(prevVideos =>
                prevVideos.map(video =>
                    video.id === videoId
                        ? { ...video, tags: tags }
                        : video
                )
            );

            // Reload tags to get updated list
            loadTags();
        } catch (error) {
            throw error;
        }
    };

    // Handler functions for game selection
    const handleChangeGame = (gameId: string) => {
        setSelectedGameId(gameId);
        setCurrentPage(1);
        loadVideosFromLibrary(1, undefined, gameId, authorFilter);
    };

    const handleChangeGameName = (gameName: string) => {
        setSelectedGameName(gameName);
    };

    const handleAuthorFilterChange = (newAuthorFilter: string) => {
        setAuthorFilter(newAuthorFilter);
        setCurrentPage(1);
        loadVideosFromLibrary(1, undefined, selectedGameId, newAuthorFilter);
    };

    const handleTagFilterChange = (newTags: string[]) => {
        setSelectedTags(newTags);
        setCurrentPage(1);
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
                type: 'video'
            });
            setAvailableTags(tags);
        } catch (error) {
            console.error("Error loading tags:", error);
            setAvailableTags([]);
        } finally {
            setIsLoadingTags(false);
        }
    };

    const loadVideosFromLibrary = async (page: number = 1, customSearch?: string, gameId?: string, customAuthorFilter?: string, customTags?: string[]) => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            toast.error("Missing workspace code or ad account ID");
            return;
        }

        setIsLoadingVideos(true);
        try {
            const selectedTagNames = customTags !== undefined ? customTags : selectedTags;

            const result = await getListGGYoutubeVideos({
                workspaceCode,
                adAccountId,
                page,
                search: customSearch !== undefined ? customSearch : (searchTerm || undefined),
                limit: pageLimit,
                tags: selectedTagNames.length > 0 ? selectedTagNames : undefined,
                gameId: gameId !== undefined ? gameId : selectedGameId,
                author: customAuthorFilter || authorFilter
            });

            if (result.videos && result.videos.length > 0) {
                // Filter videos by author
                const currentAuthorFilter = customAuthorFilter !== undefined ? customAuthorFilter : authorFilter;
                let filteredVideos = result.videos;

                if (currentAuthorFilter === "personal") {
                    filteredVideos = result.videos.filter((video: YoutubeVideoLibraryData) => video.author === userInfo?.username);
                } else if (currentAuthorFilter === "others") {
                    filteredVideos = result.videos.filter((video: YoutubeVideoLibraryData) => video.author !== userInfo?.username);
                }

                setLibraryVideos(filteredVideos);
                setCurrentPage(result.currentPage || page);
                setTotalPages(result.totalPages || 0);
                setTotalRecords(result.totalRecords || 0);

                // Notify parent component about video data
                if (onVideoDataUpdate) {
                    onVideoDataUpdate(filteredVideos);
                }
            } else {
                setLibraryVideos([]);
                setCurrentPage(1);
                setTotalPages(0);
                setTotalRecords(0);
                if (onVideoDataUpdate) {
                    onVideoDataUpdate([]);
                }
            }
        } catch (error) {
            setLibraryVideos([]);
            setCurrentPage(1);
            setTotalPages(0);
            setTotalRecords(0);
            if (onVideoDataUpdate) {
                onVideoDataUpdate([]);
            }
            toast.error("Cannot load YouTube video list");
        } finally {
            setIsLoadingVideos(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            loadVideosFromLibrary(newPage);
        }
    };

    const handleLimitChange = (newLimit: number) => {
        setPageLimit(newLimit);
        setCurrentPage(1);
        loadVideosFromLibrary(1);
    };

    const handleSearch = () => {
        setSearchTerm(searchQuery);
        setCurrentPage(1);
        loadVideosFromLibrary(1, searchQuery, selectedGameId, authorFilter);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    const handleUploadSuccess = (data: any) => {
        console.log("Videos uploaded successfully:", data);
        toast.success("Videos uploaded successfully!");
        setUploadDialogOpen(false);
        // Refresh tags and video library
        loadTags();
        loadVideosFromLibrary(1);
    };

    // Video preview functions
    const openYouTubeVideo = (youtubeVideoId: string) => {
        setSelectedVideoToPlay(youtubeVideoId);
    };

    const closeVideoPlayer = () => {
        setSelectedVideoToPlay(null);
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

    // Load tags when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadTags();
        }
    }, [workspaceCode, adAccountId]);

    // Load videos when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadVideosFromLibrary(1);
        }
    }, [workspaceCode, adAccountId, selectedGameId, authorFilter, selectedTags]);

    // Sort tags: selected tags first, then unselected tags. Within each group, sort by totalVideos descending
    const sortedTagOptions = useMemo(() => {
        const allOptions = availableTags.map(tag => ({
            label: tag.tag,
            value: tag.tag,
            totalVideos: tag.totalVideos || 0
        }));
        return allOptions.sort((a, b) => {
            const aSelected = selectedTags.includes(a.value);
            const bSelected = selectedTags.includes(b.value);

            // First, sort by selection status: selected tags first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Within the same selection status, sort by totalVideos descending
            return b.totalVideos - a.totalVideos;
        });
    }, [availableTags, selectedTags]);

    // Debounced search effect
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery !== '') {
                handleSearch();
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const renderVideoCard = (video: YoutubeVideoLibraryData, index: number) => {
        const thumbnailUrl = `https://img.youtube.com/vi/${video.youtubeVideoId}/mqdefault.jpg`;
        const isSelected = isVideoSelected(video);

        return (
            <Card
                key={video.id || index}
                className={`overflow-hidden hover:shadow-lg transition-shadow ${isSelectionMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                onClick={isSelectionMode ? () => handleVideoClick(video) : undefined}
            >
                <div className="aspect-video bg-gray-200 flex items-center justify-center relative group">
                    <img
                        src={thumbnailUrl}
                        alt={video.fileName || `Video ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                    />
                    <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${thumbnailUrl ? 'hidden' : ''}`}>
                        <div>
                            <FiPlay className="w-4 h-4 mx-auto mb-1" />
                            <p>No Preview</p>
                        </div>
                    </div>

                    {/* Author icon positioned at top right corner of the image container */}
                    {!isCurrentUserAuthor(video) && (
                        <div className="absolute top-2 right-2 z-10 bg-primary px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
                            <FiUsers className="h-3 w-3 text-white flex-shrink-0" />
                            <span className="text-xs text-white truncate max-w-20">{video.author}</span>
                        </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="bg-opacity-80 rounded-full p-2"
                            onClick={(e) => {
                                e.stopPropagation();
                                openYouTubeVideo(video.youtubeVideoId);
                            }}
                        >
                            <FiPlay className="h-6 w-6 text-white" />
                        </Button>
                    </div>
                </div>
                <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                        <div className="text-sm font-medium truncate flex-1" title={video.fileName}>
                            {video.fileName || `video_${index + 1}.mp4`}
                        </div>
                        <div className="flex items-center space-x-1">
                            {isVideoSynchronized(video) && (
                                <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0" />
                            )}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                        <FiMoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleSync(video)} disabled={isVideoSynchronized(video)}>
                                        <FiRefreshCw className="h-4 w-4 mr-2" />
                                        {isVideoSynchronized(video) ? "Synced" : "Sync"}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleOpenCreateTagModal(video)} disabled={!isCurrentUserAuthor(video)}>
                                        <FiPlus className="h-4 w-4 mr-2" />
                                        Manage tag
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleShare(video)} disabled={!isCurrentUserAuthor(video)}>
                                        <FiShare className="h-4 w-4 mr-2" />
                                        {video.shared ? "Unshare" : "Share"}
                                    </DropdownMenuItem>
                                    {!isCurrentUserAuthor(video) && video.replication === null && (
                                        <DropdownMenuItem onClick={() => handleSaveToLibrary(video)}>
                                            <FiDownload className="h-4 w-4 mr-2" />
                                            Save to library
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleDelete(video)} className="text-red-600 hover:text-red-700 hover:bg-red-50" disabled={!isCurrentUserAuthor(video)}>
                                        <FiTrash2 className="h-4 w-4 text-red-600" />
                                        Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center text-xs text-gray-500">
                            <Gamepad2Icon className="h-3 w-3 mr-1" />
                            <span className="truncate">
                                {(() => {
                                    const gameNames = video.gameId.split(",").map((gameId: string) => filteredGames.find((game: any) => game.appNameID === gameId)?.appName).filter(Boolean);
                                    return gameNames.length > 3
                                        ? gameNames.slice(0, 3).join(" • ") + " ..."
                                        : gameNames.join(" • ");
                                })()}
                            </span>
                        </div>
                    </div>
                    {isCurrentUserAuthor(video) && <TagsDisplay tags={video.tags} />}
                    {/* Selection indicator */}
                    {isSelectionMode && isSelected && (
                        <div className="absolute bottom-1 right-1 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                            <span className="text-xs">✓</span>
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    };

    const renderVideoList = (video: YoutubeVideoLibraryData, index: number) => {
        const thumbnailUrl = `https://img.youtube.com/vi/${video.youtubeVideoId}/mqdefault.jpg`;
        const isSelected = isVideoSelected(video);

        return (
            <Card
                key={video.id || index}
                className={`flex overflow-hidden hover:shadow-lg transition-shadow ${isSelectionMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                onClick={isSelectionMode ? () => handleVideoClick(video) : undefined}
            >
                <div className="w-32 h-20 bg-gray-200 flex items-center justify-center relative group flex-shrink-0 self-center">
                    <img
                        src={thumbnailUrl}
                        alt={video.fileName || `Video ${index + 1}`}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                    />
                    <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${thumbnailUrl ? 'hidden' : ''}`}>
                        <div>
                            <FiPlay className="w-4 h-4 mx-auto mb-1" />
                            <p>No Preview</p>
                        </div>
                    </div>

                    {/* Play button overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="bg-opacity-80 rounded-full p-2"
                            onClick={(e) => {
                                e.stopPropagation();
                                openYouTubeVideo(video.youtubeVideoId);
                            }}
                        >
                            <FiPlay className="h-6 w-6 text-white" />
                        </Button>
                    </div>
                </div>
                <CardContent className="p-3 flex-1">
                    <div className="flex items-center justify-between mb-1">
                        <div className="text-sm font-medium truncate" title={video.fileName}>
                            {video.fileName || `video_${index + 1}.mp4`}
                        </div>
                        <div className="flex items-center space-x-2">
                            <div className="flex items-center text-xs text-gray-500">
                                {isCurrentUserAuthor(video) ? (
                                    <FiUser className="h-3 w-3 mr-1" />
                                ) : (
                                    <FiUsers className="h-3 w-3 mr-1" />
                                )}
                                <span className="truncate">{video.author}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                                {isVideoSynchronized(video) && (
                                    <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0" />
                                )}
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                            <FiMoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => handleSync(video)} disabled={isVideoSynchronized(video)}>
                                            <FiRefreshCw className="h-4 w-4 mr-2" />
                                            {isVideoSynchronized(video) ? "Synced" : "Sync"}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleOpenCreateTagModal(video)} disabled={!isCurrentUserAuthor(video)}>
                                            <FiPlus className="h-4 w-4 mr-2" />
                                            Manage tag
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleShare(video)} disabled={!isCurrentUserAuthor(video)}>
                                            <FiShare className="h-4 w-4 mr-2" />
                                            {video.shared ? "Unshare" : "Share"}
                                        </DropdownMenuItem>
                                        {!isCurrentUserAuthor(video) && video.replication === null && (
                                            <DropdownMenuItem onClick={() => handleSaveToLibrary(video)}>
                                                <FiDownload className="h-4 w-4 mr-2" />
                                                Save to library
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => handleDelete(video)} className="text-red-600 hover:text-red-700 hover:bg-red-50" disabled={!isCurrentUserAuthor(video)}>
                                            <FiTrash2 className="h-4 w-4 text-red-600" />
                                            Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center text-xs text-gray-500 mt-1">
                        <Gamepad2Icon className="h-3 w-3 mr-1 ml-2" /> <span className="truncate">{video.gameId.split(",").map((gameId: string) => filteredGames.find((game: any) => game.appNameID === gameId)?.appName).join(" • ")}</span>
                    </div>
                    {isCurrentUserAuthor(video) && <TagsDisplay tags={video.tags} maxVisibleTags={5} />}
                    {/* Selection indicator */}
                    {isSelectionMode && isSelected && (
                        <div className="absolute bottom-1 right-1 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                            <span className="text-xs">✓</span>
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    };

    return (
        <>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <GameSelector
                            games={filteredGames}
                            handleChangeGame={handleChangeGame}
                            handleChangeGameName={handleChangeGameName}
                            defaultGameId={selectedGameId}
                        />
                        <Input
                            placeholder="Search videos..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyPress={handleKeyPress}
                            className="w-50"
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
                                                {tagData.totalVideos >= 100 ? '99+' : tagData.totalVideos} videos
                                            </span>
                                        )}
                                        {/* {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />} */}
                                    </>
                                );
                            }}
                        />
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
                            <SelectContent>
                                <SelectItem value="10">10/page</SelectItem>
                                <SelectItem value="20">20/page</SelectItem>
                                <SelectItem value="50">50/page</SelectItem>
                                <SelectItem value="100">100/page</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center space-x-2">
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


                {/* Videos Display */}
                {isLoadingVideos ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
                            <p className="text-gray-500">Loading videos...</p>
                        </div>
                    </div>
                ) : libraryVideos.length > 0 ? (
                    <>
                        {viewMode === 'grid' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
                                {libraryVideos.map((video: YoutubeVideoLibraryData, index: number) => renderVideoCard(video, index))}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {libraryVideos.map((video: YoutubeVideoLibraryData, index: number) => renderVideoList(video, index))}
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
                        <div className="text-gray-400 mb-2">No videos found</div>
                        <p className="text-sm">Try adjusting your search or filters</p>
                    </div>
                )}
            </div>

            {/* Video Upload Dialog */}
            <DialogVideoUploader
                open={uploadDialogOpen}
                onOpenChange={setUploadDialogOpen}
                onUpload={handleUploadSuccess}
            />

            {/* Inline YouTube Video Player */}
            {selectedVideoToPlay && (
                <Dialog open={!!selectedVideoToPlay} onOpenChange={() => closeVideoPlayer()}>
                    <DialogContent className="max-w-4xl max-h-[80vh] p-5">
                        <DialogHeader>
                            <DialogTitle>YouTube Video Player</DialogTitle>
                        </DialogHeader>
                        <div className="relative">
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

            {/* Tag Management Dialog */}
            <DialogTagManage
                open={tagManagementOpen}
                onOpenChange={setTagManagementOpen}
                type="video"
                id={selectedVideoForTags?.id || ""}
                currentTags={selectedVideoForTags?.tags || []}
                fileName={selectedVideoForTags?.fileName}
                availableTags={availableTags}
                onSaveTags={handleSaveTags}
            />
        </>
    );
}; 