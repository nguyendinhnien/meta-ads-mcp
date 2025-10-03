"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FiUpload, FiGrid, FiList, FiPlay, FiClock, FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiCheck, FiUser, FiUsers } from "react-icons/fi";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";
import { DialogVideoUploader } from "./dialogVideoUploader";
import { toast } from "sonner";
import { GameSelector } from "@/components/custom/game-selector";
import { YoutubeVideoAccountData, YoutubeVideoLibraryData } from "@/lib/types-gg";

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

    const { getListGGYoutubeVideos } = useApiGGAsset();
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

    const loadVideosFromLibrary = async (page: number = 1, customSearch?: string, gameId?: string, customAuthorFilter?: string) => {
        if (!workspaceCode.trim() || !adAccountId.trim()) {
            toast.error("Missing workspace code or ad account ID");
            return;
        }

        setIsLoadingVideos(true);
        try {
            const result = await getListGGYoutubeVideos({
                workspaceCode,
                adAccountId,
                page,
                search: customSearch !== undefined ? customSearch : (searchTerm || undefined),
                limit: pageLimit,
                gameId: gameId || selectedGameId,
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
        // Refresh the video library
        loadVideosFromLibrary(1);
    };

    // Video preview functions
    const openYouTubeVideo = (youtubeVideoId: string) => {
        setSelectedVideoToPlay(youtubeVideoId);
    };

    const closeVideoPlayer = () => {
        setSelectedVideoToPlay(null);
    };

    // Load videos when component mounts or when adAccountId/workspaceCode changes
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadVideosFromLibrary(1);
        }
    }, [workspaceCode, adAccountId]);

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
                        {isVideoSynchronized(video) && (
                            <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0 ml-2" />
                        )}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center text-xs text-gray-500">
                            {isCurrentUserAuthor(video) ? (
                                <FiUser className="h-3 w-3 mr-1" />
                            ) : (
                                <FiUsers className="h-3 w-3 mr-1" />
                            )}
                            <span className="truncate">{video.author}</span>
                        </div>
                    </div>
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
                <div className="w-32 h-20 bg-gray-200 flex items-center justify-center relative group flex-shrink-0">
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
                        {isVideoSynchronized(video) && (
                            <FiCheck className="h-4 w-4 text-green-500 flex-shrink-0 ml-2" />
                        )}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center text-xs text-gray-500">
                            {isCurrentUserAuthor(video) ? (
                                <FiUser className="h-3 w-3 mr-1" />
                            ) : (
                                <FiUsers className="h-3 w-3 mr-1" />
                            )}
                            <span className="truncate">{video.author}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm">View</Button>
                            <Button variant="outline" size="sm">Download</Button>
                        </div>
                    </div>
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
                        <Select value={authorFilter} onValueChange={handleAuthorFilterChange}>
                            <SelectTrigger className="w-32">
                                <SelectValue placeholder="Author" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="personal">Personal</SelectItem>
                                <SelectItem value="others">Others</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={pageLimit.toString()} onValueChange={(value) => handleLimitChange(Number(value))}>
                            <SelectTrigger className="w-24">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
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
        </>
    );
}; 