"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VideoIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface YouTubeVideoAsset {
    id: string;
    resource_name: string;
    youtube_video_id: string;
    youtube_video_title: string;
}

interface VideoLibraryProps {
    workspaceCode: string;
    adAccountId: string;
    selectedVideos: string[];
    onVideoSelect: (video: YouTubeVideoAsset) => void;
    onUploadClick: () => void;
    onVideoPlay: (youtubeVideoId: string) => void;
    maxVideos?: number;
    onVideoDataUpdate?: (videos: YouTubeVideoAsset[]) => void;
}

export const VideoLibrary: React.FC<VideoLibraryProps> = ({
    workspaceCode,
    adAccountId,
    selectedVideos,
    onVideoSelect,
    onUploadClick,
    onVideoPlay,
    maxVideos = 20,
    onVideoDataUpdate
}) => {
    const [libraryVideos, setLibraryVideos] = useState<YouTubeVideoAsset[]>([]);
    const [isLoadingVideoLibrary, setIsLoadingVideoLibrary] = useState(false);
    const [currentVideoPage, setCurrentVideoPage] = useState(1);
    const [totalVideoPages, setTotalVideoPages] = useState(0);
    const [totalVideoRecords, setTotalVideoRecords] = useState(0);
    const [videoPageLimit, setVideoPageLimit] = useState(20);

    const { getListGGYoutubeVideos } = useApiGGAsset();

    const isVideoSelected = (resourceName: string) => {
        return selectedVideos.includes(resourceName);
    };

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
                // Notify parent component about video data
                if (onVideoDataUpdate) {
                    onVideoDataUpdate(result.videos);
                }
            } else {
                setLibraryVideos([]);
                setCurrentVideoPage(1);
                setTotalVideoPages(0);
                setTotalVideoRecords(0);
                if (onVideoDataUpdate) {
                    onVideoDataUpdate([]);
                }
            }
        } catch (error) {
            setLibraryVideos([]);
            setCurrentVideoPage(1);
            setTotalVideoPages(0);
            setTotalVideoRecords(0);
            if (onVideoDataUpdate) {
                onVideoDataUpdate([]);
            }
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

    const handleVideoClick = (video: YouTubeVideoAsset) => {
        onVideoSelect(video);
    };

    const handlePlayClick = (e: React.MouseEvent, youtubeVideoId: string) => {
        e.stopPropagation();
        onVideoPlay(youtubeVideoId);
    };

    // Load videos when component mounts or when dependencies change
    useEffect(() => {
        if (workspaceCode && adAccountId) {
            loadVideosFromLibrary(1);
        }
    }, [workspaceCode, adAccountId]);

    return (
        <div className="space-y-4">
            {/* Pagination Controls for Videos */}
            <div className="flex items-center justify-between pb-4 border-b">
                {/* Left side: Upload button */}
                <div className="flex items-center gap-2">
                    <div className="flex items-end">
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={onUploadClick}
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
                                onClick={() => handleVideoClick(video)}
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
                                            onClick={(e) => handlePlayClick(e, video.youtube_video_id)}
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
