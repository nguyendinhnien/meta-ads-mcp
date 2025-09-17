import { useEffect, useState } from "react";

import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CircleIcon, EditIcon } from "lucide-react";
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
}: {
    currentAdGroupIndex: number;
    currentAdGroup: GoogleAdGroupData | undefined;
    setAdGroupInfo: (index: number, adGroupInfo: GoogleAdGroupData) => void;
        isShow: boolean;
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

    useEffect(() => {
        setAdGroupInfo(currentAdGroupIndex, {
            id,
            status: status as GoogleStatus,
            adGroupName,
            ad: {
                id: currentAdGroup?.ad.id ?? "0",
                headlines,
                descriptions,
                images: [],
                youtubeVideos: [],
                metrics: currentAdGroup?.ad.metrics ?? null,
                lastUpdated: currentAdGroup?.ad.lastUpdated ?? "",
            },
            metrics: currentAdGroup?.metrics ?? null,
            lastUpdated: currentAdGroup?.lastUpdated ?? "",
        });
        // }
    }, [id, status, adGroupName, headlines, descriptions, youtubeVideos]);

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
            setIsInit(false);
        }
    }, [currentAdGroup, isInit])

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
                        <DialogDescription>
                            Add up to 20 (recommended)
                        </DialogDescription>
                        <Button
                            variant="outline"
                            size="sm"
                            // onClick={() => switchToTab("image-library")}
                            className={"ml-2 " + (descriptions.length <= MIN_DESCRIPTIONS ? "invisible" : "visible")}
                            disabled={descriptions.length <= MIN_DESCRIPTIONS}
                        >
                            <EditIcon className="h-4 w-4" />Edit images
                        </Button>
                        <Separator className="my-2" />
                        <DialogTitle>YouTube Videos</DialogTitle>
                        <DialogDescription>
                            Add up to 20 (recommended)
                        </DialogDescription>
                        <Button
                            variant="outline"
                            size="sm"
                            // onClick={() => switchToTab("youtube-videos")}
                            className={"ml-2 " + (youtubeVideos.length <= MIN_YOUTUBE_VIDEOS ? "invisible" : "visible")}
                            disabled={youtubeVideos.length <= MIN_YOUTUBE_VIDEOS}
                        >
                            <EditIcon className="h-4 w-4" />Edit YouTube videos
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};
