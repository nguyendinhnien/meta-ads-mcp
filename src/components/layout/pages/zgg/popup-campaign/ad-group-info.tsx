import { useEffect, useState } from "react";

import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CircleIcon, EditIcon, ImageIcon, VideoIcon, XIcon, PlusIcon } from "lucide-react";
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

export const AdGroupInfo = ({
    currentAdGroupIndex,
    currentAdGroup,
    setAdGroupInfo,
    isShow,
    libraryImages = [],
    libraryVideos = [],
    onSwitchToImagesTab,
    onSwitchToVideosTab,
}: {
    currentAdGroupIndex: number;
    currentAdGroup: GoogleAdGroupData | undefined;
    setAdGroupInfo: (index: number, adGroupInfo: GoogleAdGroupData) => void;
        isShow: boolean;
        libraryImages?: any[];
        libraryVideos?: any[];
        onSwitchToImagesTab?: () => void;
        onSwitchToVideosTab?: () => void;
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

    const handleChangeName = (e: any) => {
        const n = e.target.value;
        setAdGroupName(n);
    };

    const handleChangeHeadline = (e: any) => {
        const index = e.target.id.split("_")[1];
        headlines[index] = e.target.value;
        setHeadlines([...headlines]);
    };

    const handleChangeDescription = (e: any) => {
        const index = e.target.id.split("_")[1];
        descriptions[index] = e.target.value;
        setDescriptions([...descriptions]);
    };

    const handleRemoveImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleRemoveVideo = (index: number) => {
        setYoutubeVideos(prev => prev.filter((_, i) => i !== index));
    };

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
            },
            metrics: currentAdGroup?.metrics ?? null,
            lastUpdated: currentAdGroup?.lastUpdated ?? "",
        });
        // }
    }, [id, status, adGroupName, headlines, descriptions, images, youtubeVideos]);

    useEffect(() => {
        if (isInit) {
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

            setIsInit(false);
        }
    }, [currentAdGroup, isInit])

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
                    onClick={onSwitchToImagesTab}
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
                    onClick={onSwitchToVideosTab}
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
        <div>
            {isShow && (
                <div>
                    <Separator className="my-2" />
                    <DialogTitle>Ad Group [#{"" + id}]</DialogTitle>
                    <DialogDescription>

                    </DialogDescription>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="campaign_name" className="text-left">
                                Ad group name
                            </Label>
                            <Input
                                id="name"
                                value={adGroupName}
                                className="col-span-3"
                                onChange={handleChangeName}
                            />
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
                        <DialogTitle>Headlines</DialogTitle>
                        {headlines.map((headline, index) => (
                            <div key={index} className="w-full relative">
                                <Input
                                    id={"headline_" + index}
                                    placeholder="Enter headline"
                                    value={headlines[index]}
                                    onChange={handleChangeHeadline}
                                    maxLength={30}
                                />
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs text-muted-foreground">
                                    {headlines[index].length}/{30}
                                </div>
                            </div>
                        ))}
                        <Separator className="my-2" />
                        <DialogTitle>Descriptions</DialogTitle>
                        {descriptions.map((description, index) => (
                            <div key={index} className="w-full relative">
                                <div className="w-full relative">
                                    <Textarea
                                        id={"description_" + index}
                                        placeholder="Enter description"
                                        value={descriptions[index]}
                                        onChange={handleChangeDescription}
                                        maxLength={90}
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                                        {descriptions[index].length}/{90}
                                    </div>
                                </div>
                            </div>
                        ))}
                        <Separator className="my-2" />
                        <DialogTitle>Images</DialogTitle>
                        {renderImagesSection()}
                        <Separator className="my-2" />
                        <DialogTitle>YouTube Videos</DialogTitle>
                        {renderVideosSection()}
                    </div>
                </div>
            )}
        </div>
    );
};
