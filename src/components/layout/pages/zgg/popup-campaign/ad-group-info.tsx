import { useEffect, useState } from "react";

import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CircleIcon, PlusIcon, Trash2Icon, EditIcon } from "lucide-react";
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

export const AdGroupInfo = ({
    currentAdGroupIndex,
    currentAdGroup,
    setAdGroupInfo,
    isShow,
    switchToTab,
}: {
    currentAdGroupIndex: number;
    currentAdGroup: GoogleAdGroupData | undefined;
    setAdGroupInfo: (index: number, adGroupInfo: GoogleAdGroupData) => void;
    isShow: boolean;
    switchToTab: (tabName: string, adGroup: GoogleAdGroupData) => void;
}) => {
    const MIN_HEADLINES = 2;
    const MIN_DESCRIPTIONS = 1;
    const MAX_HEADLINES = 5;
    const MAX_DESCRIPTIONS = 5;
    const MIN_IMAGES = 0;
    const MAX_IMAGES = 20;

    const [id, setId] = useState("0");
    const [status, setStatus] = useState("");
    const [adGroupName, setAdGroupName] = useState("");
    const [headlines, setHeadlines] = useState<string[]>([]);
    const [descriptions, setDescriptions] = useState<string[]>([]);
    const [images, setImages] = useState<string[]>([]);
    const [youtubeVideos, setYoutubeVideos] = useState<string[]>([]);
    const [isInit, setIsInit] = useState<boolean>(true);
    const [isShowRemoveHeadline, setIsShowRemoveHeadline] = useState<boolean>(false);
    const [isShowRemoveDescription, setIsShowRemoveDescription] = useState<boolean>(false);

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

    const addNewHeadline = () => {
        console.log("add new headline");
        const hls = [...headlines];
        hls.push("");
        setHeadlines(hls);
    };
    const addNewDescription = () => {
        console.log("add new descriptions");
        const ds = [...descriptions];
        ds.push("");
        setDescriptions(ds);
    };
    const removeHeadline = (index: number) => {
        const newHeadlines = headlines.filter((_, i) => i !== index);
        setHeadlines(newHeadlines);
    };
    const removeDescription = (index: number) => {
        const newDescriptions = descriptions.filter((_, i) => i !== index);
        setDescriptions(newDescriptions);
    };

    useEffect(() => {
        if (isShowRemoveHeadline && headlines.length <= MIN_HEADLINES) {
            setIsShowRemoveHeadline(false);
        }
        if (isShowRemoveDescription && descriptions.length <= MIN_DESCRIPTIONS) {
            setIsShowRemoveDescription(false);
        }
    }, [headlines, descriptions, isShowRemoveHeadline, isShowRemoveDescription]);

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
            },
        });
        // }
    }, [id, status, adGroupName, headlines, descriptions, youtubeVideos]);

    useEffect(() => {
        if (isInit) {
            setId(currentAdGroup?.id ?? "0");
            setStatus(currentAdGroup?.status ?? "PAUSED");
            setAdGroupName(currentAdGroup?.adGroupName ?? "");
            const headlines = currentAdGroup?.ad.headlines ?? [];
            setHeadlines([...headlines]);
            const descriptions = currentAdGroup?.ad.descriptions ?? [];
            setDescriptions([...descriptions]);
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
                        <DialogDescription>
                            Each headline needs to be 30 characters or less
                        </DialogDescription>
                        {headlines.map((headline, index) => (
                            <div key={index} className="grid grid-cols-24 items-center gap-4">
                                <Label htmlFor="campaign_name" className="text-left col-span-6">
                                    Headline #{index + 1}
                                </Label>
                                <Input
                                    id={"headline_" + index}
                                    value={headlines[index]}
                                    className={(index >= MIN_HEADLINES && isShowRemoveHeadline) ? "col-span-15" : "col-span-18"}
                                    onChange={handleChangeHeadline}
                                    maxLength={30}
                                />
                                {index >= MIN_HEADLINES && isShowRemoveHeadline && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeHeadline(index)}
                                    >
                                        <Trash2Icon className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        ))}
                        <div className="grid grid-cols-2 items-center gap-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => addNewHeadline()}
                                className="ml-2"
                                disabled={headlines.length >= MAX_HEADLINES}
                            >
                                <PlusIcon className="h-4 w-4" />New headline
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsShowRemoveHeadline(!isShowRemoveHeadline)}
                                className={"ml-2 " + (headlines.length <= MIN_HEADLINES ? "invisible" : "visible")}
                                disabled={headlines.length <= MIN_HEADLINES}
                            >
                                <EditIcon className="h-4 w-4" />{isShowRemoveHeadline ? "Hide remove headline" : "Show remove headline"}
                            </Button>
                        </div>
                        <Separator className="my-2" />
                        <DialogTitle>Descriptions</DialogTitle>
                        <DialogDescription>
                            Each description needs to be 90 characters or less
                        </DialogDescription>
                        {descriptions.map((description, index) => (
                            <div key={index} className="grid grid-cols-24 items-center gap-4">
                                <Label htmlFor="campaign_name" className="text-left col-span-6">
                                    Descriptions #{index + 1}
                                </Label>
                                <Input
                                    // disabled={action !== "create"}
                                    id={"description_" + index}
                                    value={descriptions[index]}
                                    className={(index >= MIN_DESCRIPTIONS && isShowRemoveDescription) ? "col-span-15" : "col-span-18"}
                                    onChange={handleChangeDescription}
                                    maxLength={90}
                                />
                                {index >= MIN_DESCRIPTIONS && isShowRemoveDescription && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeDescription(index)}
                                    >
                                        <Trash2Icon className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        ))}
                        <div className="grid grid-cols-2 items-center gap-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => addNewDescription()}
                                className="ml-2"
                                disabled={descriptions.length >= MAX_DESCRIPTIONS}
                            >
                                <PlusIcon className="h-4 w-4" />New description
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsShowRemoveDescription(!isShowRemoveDescription)}
                                className={"ml-2 " + (descriptions.length <= MIN_DESCRIPTIONS ? "invisible" : "visible")}
                                disabled={descriptions.length <= MIN_DESCRIPTIONS}
                            >
                                <EditIcon className="h-4 w-4" />{isShowRemoveDescription ? "Hide remove description" : "Show remove description"}
                            </Button>
                        </div>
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
                    </div>
                </div>
            )}
        </div>
    );
};
