import { useEffect, useState, useRef } from "react";

import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { GoogleAdGroupData } from "@/lib/types-gg";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";

export const ImageLibrary = ({
    currentAdGroup,
    // setAdGroupInfo,
    // isShow,
    // switchToTab,
}: {
    currentAdGroup: GoogleAdGroupData | undefined;
    // setAdGroupInfo: (index: number, adGroupInfo: GoogleAdGroupData) => void;
    // isShow: boolean;
    // switchToTab: (tabName: string) => void;
}) => {
    const {
        isLoading: isLoadingCampaign,
        isError: isErrorCampaign,
        getListGGImageAssets,
    } = useApiGGCampaign();

    // Store getListCampaigns in a ref to prevent it from causing infinite loops
    const getListGGImageAssetsRef = useRef(getListGGImageAssets);
    const fetchImageAssets = async () => {
        const responseData = await getListGGImageAssetsRef.current();
        console.log(responseData);
    };

    // Update the ref when getListGGImageAssets changes
    useEffect(() => {
        getListGGImageAssetsRef.current = getListGGImageAssets;
    }, [getListGGImageAssets]);


    useEffect(() => {
        fetchImageAssets();
    }, []);

    const MIN_IMAGES = 0;
    const MAX_IMAGES = 20;

    const [id, setId] = useState("0");
    const [images, setImages] = useState<string[]>([]);
    const [isInit, setIsInit] = useState<boolean>(true);

    useEffect(() => {
        if (isInit) {
            const images = currentAdGroup?.ad.images ?? [];
            setImages([...images]);
            setIsInit(false);
        }
    }, [currentAdGroup, isInit])

    return (
        <div>
            <div>
                <Separator className="my-2" />
                <DialogTitle>Ad Group [#{"" + id}]</DialogTitle>
                <DialogDescription>

                </DialogDescription><img src="https://tpc.googlesyndication.com/simgad/15838574335205574330" alt="Ad Image" />
                {/* <div className="grid gap-4 py-4">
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
                        onClick={() => switchToTab("image-library")}
                        className={"ml-2 " + (descriptions.length <= MIN_DESCRIPTIONS ? "invisible" : "visible")}
                        disabled={descriptions.length <= MIN_DESCRIPTIONS}
                    >
                        <EditIcon className="h-4 w-4" />Edit images
                    </Button>
                </div> */}
            </div>
        </div>
    );
};
