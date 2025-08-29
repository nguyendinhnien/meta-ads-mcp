"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FiSearch, FiUpload, FiFilter, FiGrid, FiList, FiPlay, FiClock, FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiX } from "react-icons/fi";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { DialogVideoUploader } from "./dialogVideoUploader";
import { toast } from "sonner";

interface YouTubeVideoAsset {
    id: string;
    resource_name: string;
    youtube_video_id: string;
    youtube_video_title: string;
}

interface VideoLibraryData {
    currentPage: number;
    totalPages: number;
    pageLimit: number;
    totalRecords: number;
    videos: YouTubeVideoAsset[];
    ids: string[];
}

export const VideoLibrary = () => {
    const searchParams = useSearchParams();
    const adAccountId = searchParams.get("adAccountId") ?? "";
    const workspaceCode = searchParams.get("workspaceCode") ?? "";

    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState(''); 
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

    // Video library state
    const [libraryVideos, setLibraryVideos] = useState<YouTubeVideoAsset[]>([]);
    const [isLoadingVideos, setIsLoadingVideos] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageLimit, setPageLimit] = useState(20);

    // Video preview state
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    const { getListGGYoutubeVideos } = useApiGGAsset();

    const loadVideosFromLibrary = async (page: number = 1) => {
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
                search: searchQuery || undefined,
                limit: pageLimit,
            });

            if (result.videos && result.videos.length > 0) {
                setLibraryVideos(result.videos);
                setCurrentPage(result.currentPage || page);
                setTotalPages(result.totalPages || 0);
                setTotalRecords(result.totalRecords || 0);
            } else {
                setLibraryVideos([]);
                setCurrentPage(1);
                setTotalPages(0);
                setTotalRecords(0);
            }
        } catch (error) {
            setLibraryVideos([]);
            setCurrentPage(1);
            setTotalPages(0);
            setTotalRecords(0);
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
        setCurrentPage(1);
        loadVideosFromLibrary(1);
    };

    const handleUploadSuccess = (data: any) => {
        console.log("Videos uploaded successfully:", data);
        toast.success("Videos uploaded successfully!");
        // Close dialog first
        setUploadDialogOpen(false);
        // Then reload videos after dialog is closed
        setTimeout(() => {
            loadVideosFromLibrary(1);
        }, 100);
    };

    // Video preview functions
    const openYouTubeVideo = (youtubeVideoId: string) => {
        setSelectedVideoToPlay(youtubeVideoId);
    };

    const closeVideoPlayer = () => {
        setSelectedVideoToPlay(null);
    };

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

    const renderVideoCard = (video: YouTubeVideoAsset, index: number) => {
        const thumbnailUrl = `https://img.youtube.com/vi/${video.youtube_video_id}/mqdefault.jpg`;

        return (
            <Card key={video.id || index} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video bg-gray-200 flex items-center justify-center relative group">
                    <img
                        src={thumbnailUrl}
                        alt={video.youtube_video_title || `Video ${index + 1}`}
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
                                openYouTubeVideo(video.youtube_video_id);
                            }}
                        >
                            <FiPlay className="h-6 w-6 text-white" />
                        </Button>
                    </div>
                </div>
                <CardContent className="p-3">
                    <div className="text-sm font-medium truncate" title={video.youtube_video_title}>
                        {video.youtube_video_title || `video_${index + 1}.mp4`}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center space-x-2">
                        <FiClock className="h-3 w-3" />
                        <span>YouTube ID: {video.youtube_video_id}</span>
                    </div>
                </CardContent>
            </Card>
        );
    };

    const renderVideoList = (video: YouTubeVideoAsset, index: number) => {
        const thumbnailUrl = `https://img.youtube.com/vi/${video.youtube_video_id}/mqdefault.jpg`;

        return (
            <Card key={video.id || index} className="flex overflow-hidden hover:shadow-lg transition-shadow">
                <div className="w-32 h-20 bg-gray-200 flex items-center justify-center relative group flex-shrink-0">
                    <img
                        src={thumbnailUrl}
                        alt={video.youtube_video_title || `Video ${index + 1}`}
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
                                openYouTubeVideo(video.youtube_video_id);
                            }}
                        >
                            <FiPlay className="h-6 w-6 text-white" />
                        </Button>
                    </div>
                </div>
                <CardContent className="p-3 flex-1">
                    <div className="text-sm font-medium mb-1" title={video.youtube_video_title}>
                        {video.youtube_video_title || `video_${index + 1}.mp4`}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center space-x-2">
                        <FiClock className="h-3 w-3" />
                        <span>YouTube ID: {video.youtube_video_id}</span>
                        <span>•</span>
                        <span>Resource: {video.resource_name}</span>
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Search videos..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 w-80"
                            />
                        </div>
                        <Button variant="outline" size="sm">
                            <FiFilter className="h-4 w-4 mr-2" />
                            Filter
                        </Button>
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
                        <Button onClick={() => setUploadDialogOpen(true)}>
                            <FiUpload className="h-4 w-4 mr-2" />
                            Upload
                        </Button>
                    </div>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between pb-4 border-b">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">Videos per page</span>
                            <select
                                value={pageLimit}
                                onChange={(e) => handleLimitChange(Number(e.target.value))}
                                className="border rounded px-2 py-1 text-sm"
                            >
                                {[10, 20, 30, 40, 50].map((limit) => (
                                    <option key={limit} value={limit}>{limit}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(1)}
                                disabled={currentPage <= 1}
                            >
                                <FiChevronsLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage <= 1}
                            >
                                <FiChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="px-2 text-sm font-medium">
                                Page {currentPage} of {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage >= totalPages}
                            >
                                <FiChevronRight className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(totalPages)}
                                disabled={currentPage >= totalPages}
                            >
                                <FiChevronsRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Videos Display */}
                {isLoadingVideos ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                        <p className="text-gray-500">Loading videos...</p>
                    </div>
                ) : libraryVideos.length > 0 ? (
                    viewMode === 'grid' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {libraryVideos.map((video, index) => renderVideoCard(video, index))}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {libraryVideos.map((video, index) => renderVideoList(video, index))}
                                </div>
                        )
                    ) : (
                        <div className="text-center text-gray-500 py-8">
                            {searchQuery ? 'No videos found matching your search' : 'No videos uploaded yet'}
                            </div>
                )}

                {/* Total count */}
                {totalRecords > 0 && (
                    <div className="text-center text-sm text-gray-500">
                        Showing {libraryVideos.length} of {totalRecords} videos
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