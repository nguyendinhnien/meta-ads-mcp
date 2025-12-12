import { useEffect, useState, useCallback, useRef } from "react";

import { DialogTitle, Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CircleIcon, ImageIcon, VideoIcon, XIcon, PlusIcon, FileTextIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleAdGroupData, GoogleStatus } from "@/lib/types-gg";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ImageLibrary } from "../media-library/imageLibrary";
import { VideoLibrary } from "../media-library/videoLibrary";
import { ContentGenerator } from "../common/content-generator";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { YoutubeVideoLibraryData } from "@/lib/types-gg";
import { toast } from "sonner";

export const AdGroupInfo = ({
    currentAdGroupIndex,
    currentAdGroup,
    setAdGroupInfo,
    isShow,
    libraryImages = [],
    libraryVideos = [],
    workspaceCode,
    adAccountId,
    onImageDataUpdate,
    onVideoDataUpdate,
    currentEditInputId,
    onEditInputIdComplete,
}: {
    currentAdGroupIndex: number;
    currentAdGroup: GoogleAdGroupData | undefined;
    setAdGroupInfo: (index: number, adGroupInfo: GoogleAdGroupData | any) => void;
    isShow: boolean;
    libraryImages?: any[];
    libraryVideos?: any[];
    workspaceCode: string;
    adAccountId: string;
    onImageDataUpdate: (images: any[]) => void;
    onVideoDataUpdate: (videos: any[]) => void;
    currentEditInputId?: string | undefined;
    onEditInputIdComplete?: () => void;
}) => {
    const MIN_HEADLINES = 2;
    const MIN_DESCRIPTIONS = 1;
    const MAX_HEADLINES = 5;
    const MAX_DESCRIPTIONS = 5;
    const MIN_IMAGES = 0;
    const MAX_IMAGES = 20;
    const MIN_YOUTUBE_VIDEOS = 0;
    const MAX_YOUTUBE_VIDEOS = 20;

    const [id, setId] = useState("0");
    const [status, setStatus] = useState("");
    const [adGroupName, setAdGroupName] = useState("");
    const [headlines, setHeadlines] = useState<string[]>(["", "", "", "", ""]);
    const [descriptions, setDescriptions] = useState<string[]>(["", "", "", "", ""]);
    const [images, setImages] = useState<string[]>([]);
    const [youtubeVideos, setYoutubeVideos] = useState<string[]>([]);
    const [isInit, setIsInit] = useState<boolean>(true);
    const [isImagesLoading, setIsImagesLoading] = useState<boolean>(false);
    const [isVideosLoading, setIsVideosLoading] = useState<boolean>(false);
    const [errors, setErrors] = useState<string[]>([]);

    // Store library data by resource_name for efficient lookup
    const [libraryImagesMap, setLibraryImagesMap] = useState<Map<string, string>>(new Map());
    const [libraryVideosMap, setLibraryVideosMap] = useState<Map<string, { videoId: string, videoTitle: string }>>(new Map());
    const [localLibraryImages, setLocalLibraryImages] = useState<any[]>([]);
    const [localLibraryVideos, setLocalLibraryVideos] = useState<YoutubeVideoLibraryData[]>([]);

    // Track if we've already completed the focus action for currentEditInputId
    const completedInputIdRef = useRef<string | undefined>(undefined);

    // API hook
    const { getListGGImageAssets, getListGGYoutubeVideoAssets } = useApiGGAsset();

    // Function to check for duplicates in headlines and descriptions
    const checkForDuplicates = useCallback((field: 'headlines' | 'descriptions', items: string[]) => {
        const nonEmptyItems = items.filter(item => item.trim().length > 0);
        const duplicates = new Set<string>();

        // Check for duplicates (case-insensitive)
        for (let i = 0; i < nonEmptyItems.length; i++) {
            for (let j = i + 1; j < nonEmptyItems.length; j++) {
                if (nonEmptyItems[i].trim().toLowerCase() === nonEmptyItems[j].trim().toLowerCase()) {
                    duplicates.add(nonEmptyItems[i].trim());
                }
            }
        }

        if (duplicates.size > 0) {
            setErrors(prev => {
                const newErrors = prev.filter(e => e !== field + "Duplicate");
                return [...newErrors, field + "Duplicate"];
            });
        } else {
            setErrors(prev => prev.filter(e => e !== field + "Duplicate"));
        }
    }, []);

    // Right Side Panel states
    const [activeTab, setActiveTab] = useState("content"); // content, images, videos
    const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

    const handleChangeName = (e: any) => {
        const n = e.target.value;
        setAdGroupName(n);
    };

    const handleChangeHeadline = (e: any) => {
        const index = parseInt(e.target.id.split("-")[1], 10);
        const newHeadlines = [...headlines];
        newHeadlines[index] = e.target.value;
        setHeadlines(newHeadlines);

        // Check for duplicates
        checkForDuplicates('headlines', newHeadlines);
    };

    const handleChangeDescription = (e: any) => {
        const index = parseInt(e.target.id.split("-")[1], 10);
        const newDescriptions = [...descriptions];
        newDescriptions[index] = e.target.value;
        setDescriptions(newDescriptions);

        // Check for duplicates
        checkForDuplicates('descriptions', newDescriptions);
    };

    useEffect(() => {
        if (!currentEditInputId) {
            completedInputIdRef.current = undefined;
            return;
        }

        // If we've already completed this inputId, don't do it again
        if (completedInputIdRef.current === currentEditInputId) {
            return;
        }

        // Determine which tab to activate based on element ID
        const determineActiveTab = (inputId: string): string => {
            if (inputId.startsWith('image-')) {
                return 'images';
            }
            if (inputId.startsWith('video-')) {
                return 'videos';
            }
            // For headline-*, description-*, or any input/textarea
            if (inputId.startsWith('headline-') || inputId.startsWith('description-')) {
                return 'content';
            }
            // Default to content for other inputs/textareas
            return 'content';
        };

        // Set active tab first
        const targetTab = determineActiveTab(currentEditInputId);
        setActiveTab(targetTab);

        // Function to find and focus element
        const findAndFocusElement = () => {
            // If already completed for this inputId, don't do it again
            if (completedInputIdRef.current === currentEditInputId) {
                return true;
            }
            let element: HTMLElement | null = null;
            if (currentEditInputId.startsWith('headline-') || currentEditInputId.startsWith('description-')) {
                const value = currentEditInputId.split('-')[1];
                const type = currentEditInputId.split('-')[0];
                element = [...document.querySelectorAll('input, textarea')].filter(e => (e as HTMLInputElement).value === value && (e as HTMLInputElement).id.startsWith(type + '-'))[0] as HTMLElement;
            } else {
                element = document.getElementById(currentEditInputId);
            }
            if (element) {
                // console.log("Found element:", element);
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                // Only focus if it's an input, textarea, or button
                if (element instanceof HTMLInputElement ||
                    element instanceof HTMLTextAreaElement ||
                    element instanceof HTMLButtonElement) {
                    element.focus();
                }
                // Mark as completed and call callback to reset currentEditInputId (only once)
                completedInputIdRef.current = currentEditInputId;
                if (onEditInputIdComplete) {
                    onEditInputIdComplete();
                }
                return true;
            }
            return false;
        };

        // Small delay to allow tab switch to render, then try to find element
        let intervalId: NodeJS.Timeout | null = null;
        const timeoutId = setTimeout(() => {
            // Try immediately
            if (findAndFocusElement()) {
                return;
            }

            // If not found, try with delays (polling)
            let attempts = 0;
            const maxAttempts = 20; // 20 attempts = 2 seconds total
            intervalId = setInterval(() => {
                attempts++;
                if (findAndFocusElement() || attempts >= maxAttempts) {
                    if (intervalId) {
                        clearInterval(intervalId);
                    }
                }
            }, 100);
        }, 100);

        return () => {
            clearTimeout(timeoutId);
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [currentEditInputId, isShow, images, libraryImagesMap, youtubeVideos, libraryVideosMap, onEditInputIdComplete]);

    const handleRemoveImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleRemoveVideo = (index: number) => {
        setYoutubeVideos(prev => prev.filter((_, i) => i !== index));
    };

    // Image/Video selection handlers
    const handleImageSelect = (image: any) => {
        // Find the account that matches current adAccountId
        const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            toast.error("Image not available for current account, sync the image first");
            return;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        // Check if image is already selected by resource_name
        if (images.includes(resourceName)) {
            // If already selected, unselect it
            setImages(prev => prev.filter(img => img !== resourceName));
            return;
        }

        // Check if max images limit reached
        if (images.filter(img => img.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 images allowed");
            return;
        }

        // Add the selected image resource_name to the images array
        setImages(prev => [...prev, resourceName]);
    };

    const handleVideoSelect = (video: YoutubeVideoLibraryData) => {
        // Find the account that matches current adAccountId
        const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);

        if (!matchingAccount) {
            toast.error("Video not available for current account, sync the video first");
            return;
        }

        // Create resource_name from accountId and assetId
        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

        // Check if video is already selected by resource_name
        if (youtubeVideos.includes(resourceName)) {
            // If already selected, unselect it
            setYoutubeVideos(prev => prev.filter(v => v !== resourceName));
            return;
        }

        // Check if max videos limit reached
        if (youtubeVideos.filter(v => v.trim().length > 0).length >= 20) {
            toast.error("Maximum 20 videos allowed");
            return;
        }

        // Add the selected video resource_name to the videos array
        setYoutubeVideos(prev => [...prev, resourceName]);
    };

    const openYouTubeVideo = (youtubeVideoId: string) => {
        setSelectedVideoToPlay(youtubeVideoId);
    };

    const closeVideoPlayer = () => {
        setSelectedVideoToPlay(null);
    };

    // Tab switching functions
    const handleSwitchToImagesTab = () => {
        setActiveTab("images");
    };

    const handleSwitchToVideosTab = () => {
        setActiveTab("videos");
    };

    // Function to fetch missing images
    const fetchMissingImages = useCallback(async (selectedImages: string[]) => {
        if (isImagesLoading) return;
        if (!selectedImages.length) return;

        // Extract IDs from resource names (split by '/' and get last element)
        const missingIds = selectedImages.filter(resourceName => !libraryImagesMap.has(resourceName)).map(resourceName => {
            const parts = resourceName.split('/');
            return parts[parts.length - 1];
        });

        if (missingIds.length === 0) return;

        setIsImagesLoading(true);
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
                        // Find the account that matches current adAccountId
                        // const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);
                        // if (matchingAccount) {
                        //     const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;
                        //     newImagesMap.set(resourceName, matchingAccount.url);
                        // }
                        newImagesMap.set(image.resource_name, image.url);
                    });
                    return newImagesMap;
                });
            }
        } catch (error) {
            console.error("Error fetching missing images:", error);
        } finally {
            setIsImagesLoading(false);
        }
    }, [workspaceCode, adAccountId, getListGGImageAssets]);

    // Function to fetch missing videos
    const fetchMissingVideos = useCallback(async (selectedVideos: string[]) => {
        if (isVideosLoading) return;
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

        setIsVideosLoading(true);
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
                            newVideosMap.set(video.resource_name, {
                                videoId: video.youtube_video_id,
                                videoTitle: video.youtube_video_title
                            });
                        }
                    });
                    return newVideosMap;
                });
            }
            setIsVideosLoading(false);
        } catch (error) {
            setIsVideosLoading(false);
            console.error("Error fetching missing videos:", error);
        }
    }, [libraryVideosMap, workspaceCode, adAccountId, getListGGYoutubeVideoAssets]);

    useEffect(() => {
        setAdGroupInfo(currentAdGroupIndex, {
            id,
            status: status as GoogleStatus,
            adGroupName,
            ad: {
                id: currentAdGroup?.ad.id ?? "0",
                headlines,
                descriptions,
                images: images,
                youtubeVideos: youtubeVideos,
                metrics: currentAdGroup?.ad.metrics ?? null,
                lastUpdated: currentAdGroup?.ad.lastUpdated ?? "",
                primaryStatus: currentAdGroup?.ad.primaryStatus ?? null,
                primaryStatusReasons: currentAdGroup?.ad.primaryStatusReasons ?? null,
                assets: currentAdGroup?.ad.assets ?? [],
            },
            metrics: currentAdGroup?.metrics ?? null,
            lastUpdated: currentAdGroup?.lastUpdated ?? "",
            primaryStatus: currentAdGroup?.primaryStatus ?? null,
            primaryStatusReasons: currentAdGroup?.primaryStatusReasons ?? null,
        });
    }, [id, status, adGroupName, headlines, descriptions, images, youtubeVideos]);

    // Update library maps when libraryImages or libraryVideos change
    useEffect(() => {
        const allImages = [...(libraryImages || []), ...(localLibraryImages || [])];
        if (allImages.length > 0) {
            setLibraryImagesMap(prevMap => {
                const newImagesMap = new Map(prevMap); // Keep existing images
                allImages.forEach(image => {
                    // Find the account that matches current adAccountId
                    const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);
                    if (matchingAccount) {
                        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;
                        newImagesMap.set(resourceName, matchingAccount.url); // Replace if key exists
                    }
                });
                return newImagesMap;
            });
        }
    }, [libraryImages, localLibraryImages, adAccountId]);

    useEffect(() => {
        const allVideos = [...(libraryVideos || []), ...(localLibraryVideos || [])];
        if (allVideos.length > 0) {
            setLibraryVideosMap(prevMap => {
                const newVideosMap = new Map(prevMap); // Keep existing videos
                allVideos.forEach(video => {
                    // Find the account that matches current adAccountId
                    const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);
                    if (matchingAccount) {
                        const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;
                        newVideosMap.set(resourceName, {
                            videoId: video.youtubeVideoId,
                            videoTitle: video.fileName
                        });
                    }
                });
                return newVideosMap;
            });
        }
    }, [libraryVideos, localLibraryVideos, adAccountId]);

    // Fetch missing images when selected images change
    useEffect(() => {
        const selectedImages = images.filter(item => item.trim().length > 0);
        if (selectedImages.length > 0) {
            fetchMissingImages(selectedImages);
        }
    }, [images, workspaceCode, adAccountId, fetchMissingImages]);

    // Fetch missing videos when selected videos change
    useEffect(() => {
        const selectedVideos = youtubeVideos.filter(item => item.trim().length > 0);
        if (selectedVideos.length > 0) {
            fetchMissingVideos(selectedVideos);
        }
    }, [youtubeVideos, workspaceCode, adAccountId, fetchMissingVideos]);

    // Reset isInit when currentAdGroupIndex changes
    useEffect(() => {
        setIsInit(true);
    }, [currentAdGroupIndex]);

    useEffect(() => {
        if (isInit && currentAdGroup && isShow) {
            setId(currentAdGroup?.id ?? "0");
            setStatus(currentAdGroup?.status ?? "PAUSED");
            setAdGroupName(currentAdGroup?.adGroupName ?? "");

            // Ensure headlines always has 5 elements
            const headlines = currentAdGroup?.ad.headlines ?? [];
            const paddedHeadlines = [...headlines];
            while (paddedHeadlines.length < 5) {
                paddedHeadlines.push("");
            }
            setHeadlines(paddedHeadlines);

            // Ensure descriptions always has 5 elements
            const descriptions = currentAdGroup?.ad.descriptions ?? [];
            const paddedDescriptions = [...descriptions];
            while (paddedDescriptions.length < 5) {
                paddedDescriptions.push("");
            }
            setDescriptions(paddedDescriptions);

            const youtubeVideos = currentAdGroup?.ad.youtubeVideos ?? [];
            setYoutubeVideos([...youtubeVideos]);

            const images = currentAdGroup?.ad.images ?? [];
            setImages([...images]);

            // Check for duplicates in initial data
            checkForDuplicates('headlines', paddedHeadlines);
            checkForDuplicates('descriptions', paddedDescriptions);

            setIsInit(false);
        }
    }, [currentAdGroup, currentAdGroupIndex, isInit, isShow, checkForDuplicates])

    const renderImagesSection = () => {
        const selectedImages = images.filter(item => item.trim().length > 0);

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                        Selected Images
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
                            const imageUrl = libraryImagesMap.get(resourceName) || '';

                            return (
                                <div key={index} className="relative group">
                                    <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                                        {imageUrl ? (
                                            <img
                                                id={"image-" + index}
                                                src={imageUrl}
                                                alt={`Selected Image ${index + 1}`}
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                }}
                                            />
                                        ) : (
                                            <div id={"image-" + index} className="w-full h-full flex items-center justify-center text-center text-xs text-gray-500">
                                                <div>
                                                    <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                    <p>No Preview</p>
                                                </div>
                                            </div>
                                        )}
                                        {imageUrl && (
                                            <div className="hidden w-full h-full flex items-center justify-center text-center text-xs text-gray-500">
                                                <div>
                                                    <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                    <p>No Preview</p>
                                                </div>
                                            </div>
                                        )}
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
                    onClick={handleSwitchToImagesTab}
                    disabled={selectedImages.length >= 20}
                    className="text-left"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Go to image library
                </Button>
            </div>
        );
    };

    const renderVideosSection = () => {
        const selectedVideos = youtubeVideos.filter(item => item.trim().length > 0);

        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                        Selected Videos
                    </Label>
                    <div className="text-sm text-muted-foreground">
                        {selectedVideos.length}/20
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
                                                id={"video-" + index}
                                                src={thumbnailUrl}
                                                alt={videoAsset?.videoTitle || `Video ${index + 1}`}
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                }}
                                            />
                                        ) : (
                                            <div id={"video-" + index} className="w-full h-full flex items-center justify-center text-center text-xs text-gray-500">
                                                <div>
                                                    <VideoIcon className="w-4 h-4 mx-auto mb-1" />
                                                    <p>No Preview</p>
                                                </div>
                                            </div>
                                        )}
                                        {thumbnailUrl && (
                                            <div className="hidden w-full h-full flex items-center justify-center text-center text-xs text-gray-500">
                                                <div>
                                                    <VideoIcon className="w-4 h-4 mx-auto mb-1" />
                                                    <p>No Preview</p>
                                                </div>
                                            </div>
                                        )}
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
                                        onClick={() => handleRemoveVideo(index)}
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
                    onClick={handleSwitchToVideosTab}
                    disabled={selectedVideos.length >= 20}
                    className="text-left"
                >
                    <PlusIcon className="w-4 h-4 mr-2" />
                    Go to video library
                </Button>
            </div>
        );
    };

    return (
        <div className="flex h-full min-h-0">
            {/* Main Form Content - Left Side with separate scroll */}
            <div className="w-1/3 flex flex-col h-full border-r">
                {isShow && (
                    <div className="flex flex-col h-full">
                        <div className="flex-1 overflow-y-auto min-h-0 p-6">
                            <div className="grid gap-4 py-4">
                                {/* <div className="grid grid-cols-4 items-center gap-4"> */}
                                <Label htmlFor="campaign_name" className="text-left">
                                    Ad group name
                                </Label>
                                <div className="w-full relative">
                                    <Textarea
                                        id="name"
                                        value={adGroupName}
                                        onChange={handleChangeName}
                                        maxLength={254}
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                                        {adGroupName.length}/{254}
                                    </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="status" className="text-left">
                                        Status
                                    </Label>
                                    <Select value={status} onValueChange={setStatus} name="status">
                                        <SelectTrigger id="status" className="col-span-3">
                                            <SelectValue placeholder="All statuses" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PAUSED">
                                                <CircleIcon
                                                    className="text-yellow-500 w-2 h-2 fill-current"
                                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                                />
                                                Paused
                                            </SelectItem>
                                            <SelectItem value="ENABLED">
                                                <CircleIcon
                                                    className="text-green-500 w-2 h-2 fill-current"
                                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                                />
                                                Enabled
                                            </SelectItem>
                                            <SelectItem value="REMOVED" disabled>
                                                <CircleIcon
                                                    className="text-grey-500 w-2 h-2 fill-current"
                                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                                />
                                                Removed
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Separator className="my-2" />
                                <DialogTitle className={errors.includes("headlinesDuplicate") ? "text-red-500" : ""}>
                                    Headlines {errors.includes("headlinesDuplicate") && <span className="text-red-500">*</span>}
                                </DialogTitle>
                                {headlines.map((headline, index) => (
                                    <div key={index} className="w-full relative">
                                        <Input
                                            id={"headline-" + index}
                                            placeholder="Enter headline"
                                            value={headlines[index]}
                                            onChange={handleChangeHeadline}
                                            maxLength={30}
                                            className={errors.includes("headlinesDuplicate") ? "border-red-500 focus-visible:ring-red-500" : ""}
                                        />
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs text-muted-foreground">
                                            {headlines[index].length}/{30}
                                        </div>
                                    </div>
                                ))}
                                {errors.includes("headlinesDuplicate") && (
                                    <p className="text-sm text-red-500">Each headline must be unique</p>
                                )}
                                <Separator className="my-2" />
                                <DialogTitle className={errors.includes("descriptionsDuplicate") ? "text-red-500" : ""}>
                                    Descriptions {errors.includes("descriptionsDuplicate") && <span className="text-red-500">*</span>}
                                </DialogTitle>
                                {descriptions.map((description, index) => (
                                    <div key={index} className="w-full relative">
                                        <div className="w-full relative">
                                            <Textarea
                                                id={"description-" + index}
                                                placeholder="Enter description"
                                                value={descriptions[index]}
                                                onChange={handleChangeDescription}
                                                maxLength={90}
                                                className={errors.includes("descriptionsDuplicate") ? "border-red-500 focus-visible:ring-red-500" : ""}
                                            />
                                            <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                                                {descriptions[index].length}/{90}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {errors.includes("descriptionsDuplicate") && (
                                    <p className="text-sm text-red-500">Each description must be unique</p>
                                )}
                                <Separator className="my-2" />
                                <DialogTitle>Images</DialogTitle>
                                {renderImagesSection()}
                                <Separator className="my-2" />
                                <DialogTitle>YouTube Videos</DialogTitle>
                                {renderVideosSection()}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Right Side Panel with Tabs - Right Side with separate scroll */}
            {isShow && (
                <div className="w-2/3 bg-gray-50 flex flex-col h-full">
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

                    {/* Tab Content with separate scroll */}
                    <div className="flex-1 overflow-y-auto min-h-0">
                        {activeTab === "images" && (
                            <div className="p-4">
                                <ImageLibrary
                                    workspaceCode={workspaceCode}
                                    adAccountId={adAccountId}
                                    selectedImages={images}
                                    onImageSelect={handleImageSelect}
                                    maxImages={20}
                                    onImageDataUpdate={(images) => {
                                        setLocalLibraryImages(images);
                                        onImageDataUpdate(images);
                                    }}
                                    isSelectionMode={true}
                                />
                            </div>
                        )}

                        {activeTab === "content" && (
                            <div className="p-4">
                                <ContentGenerator
                                    workspaceCode={workspaceCode}
                                    adAccountId={adAccountId}
                                    formData={{
                                        headlines: headlines,
                                        descriptions: descriptions
                                    }}
                                    onApplyContent={(content, field) => {
                                        if (field === 'headlines') {
                                            // Check for duplicates first
                                            const isDuplicate = headlines.some(item =>
                                                item.trim().toLowerCase() === content.trim().toLowerCase()
                                            );

                                            if (isDuplicate) {
                                                console.error(`This headline already exists in the headlines section`);
                                                return;
                                            }

                                            // Find first empty field to fill
                                            const firstEmptyIndex = headlines.findIndex(item => item.trim() === '');
                                            if (firstEmptyIndex !== -1) {
                                                const newHeadlines = [...headlines];
                                                newHeadlines[firstEmptyIndex] = content;
                                                setHeadlines(newHeadlines);
                                                checkForDuplicates('headlines', newHeadlines);
                                            } else if (headlines.length < 5) {
                                                const newHeadlines = [...headlines, content];
                                                setHeadlines(newHeadlines);
                                                checkForDuplicates('headlines', newHeadlines);
                                            }
                                        } else if (field === 'descriptions') {
                                            // Check for duplicates first
                                            const isDuplicate = descriptions.some(item =>
                                                item.trim().toLowerCase() === content.trim().toLowerCase()
                                            );

                                            if (isDuplicate) {
                                                console.error(`This description already exists in the descriptions section`);
                                                return;
                                            }

                                            // Find first empty field to fill
                                            const firstEmptyIndex = descriptions.findIndex(item => item.trim() === '');
                                            if (firstEmptyIndex !== -1) {
                                                const newDescriptions = [...descriptions];
                                                newDescriptions[firstEmptyIndex] = content;
                                                setDescriptions(newDescriptions);
                                                checkForDuplicates('descriptions', newDescriptions);
                                            } else if (descriptions.length < 5) {
                                                const newDescriptions = [...descriptions, content];
                                                setDescriptions(newDescriptions);
                                                checkForDuplicates('descriptions', newDescriptions);
                                            }
                                        }
                                    }}
                                />
                            </div>
                        )}

                        {activeTab === "videos" && (
                            <div className="p-4">
                                <VideoLibrary
                                    workspaceCode={workspaceCode}
                                    adAccountId={adAccountId}
                                    selectedVideos={youtubeVideos}
                                    onVideoSelect={handleVideoSelect}
                                    maxVideos={20}
                                    onVideoDataUpdate={(videos) => {
                                        setLocalLibraryVideos(videos);
                                        onVideoDataUpdate(videos);
                                    }}
                                    isSelectionMode={true}
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}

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
        </div>
    );
};
