import { useEffect, useState } from "react";

import { GoogleAdGroupData, GoogleCampaignData, GoogleStatus } from "@/lib/types-gg";
import { AdGroupInfo } from "./ad-group-info";
import { Button } from "@/components/ui/button";
import { PlusIcon, CircleIcon } from "lucide-react";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export const ListAdGroupsInfo = ({
    currentCampaign,
    setListAdGroupsInfo,
    switchToTab,
}: {
    currentCampaign: GoogleCampaignData | undefined;
    setListAdGroupsInfo: (adGroupInfo: GoogleAdGroupData[]) => void;
    switchToTab: (tabName: string, adGroup: GoogleAdGroupData) => void;
}) => {
    const SHOW_ALL = "-100";
    const [newGroupId, setNewGroupId] = useState(-1);
    const [adGroupIndex, setAdGroupIndex] = useState("0");
    const [adGroups, setAdGroups] = useState<GoogleAdGroupData[]>([]);
    const cbAdGroupInfo = (index: number, adGroupInfo: GoogleAdGroupData) => {
        adGroups[index] = adGroupInfo;
        setAdGroups(JSON.parse(JSON.stringify(adGroups)));
    };

    const addNewAdGroup = () => {
        console.log("add new ad group");
        adGroups.push({
            id: newGroupId + "",
            status: GoogleStatus.PAUSED,
            adGroupName: "",
            ad: {
                id: "0",
                headlines: ["", ""],
                descriptions: [""],
                images: [],
                youtubeVideos: [],
            },
        });
        setNewGroupId(newGroupId - 1);
        setAdGroups(JSON.parse(JSON.stringify(adGroups)));
        setAdGroupIndex("" + (adGroups.length - 1));
    };

    useEffect(() => {
        setListAdGroupsInfo(adGroups);
        // console.log(adGroups);
    }, [adGroups]);

    useEffect(() => {
        console.log(adGroupIndex);
    }, [adGroupIndex]);

    useEffect(() => {
        const tmp = currentCampaign?.adGroups ?? [];
        setAdGroups(JSON.parse(JSON.stringify(tmp)));
    }, [currentCampaign])

    return (
        <div>
            <div className="grid grid-cols-4 items-center">
                <Select value={adGroupIndex} onValueChange={setAdGroupIndex} name="Ad group">
                    <SelectTrigger id="status" className="col-span-3">
                        <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                        {adGroups.map((adGroup, index) => (
                            <div key={index}>
                                <SelectItem value={index + ""}>
                                    <CircleIcon
                                        className={"text-" + (adGroup.status == "PAUSED" ? "yellow" : (adGroup.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                                        style={{ width: '0.5rem', height: '0.5rem' }}
                                    />
                                    {adGroup.adGroupName === "" ? "(new)" : adGroup.adGroupName} / {adGroup.ad.headlines.filter(headline => headline !== "").length + " headlines"} - {adGroup.ad.descriptions.filter(descrition => descrition !== "").length + " descriptions"}
                                </SelectItem>
                            </div>
                        ))}
                    </SelectContent>
                </Select>
                <Button
                    variant="ghost"
                    size="lg"
                    onClick={() => addNewAdGroup()}
                    className="ml-2"
                    disabled={adGroups.length >= 5}
                >
                    <PlusIcon className="h-4 w-4" />New group
                </Button>
            </div>
            {adGroups !== undefined && adGroups.map((adGroup, index) => (
                <AdGroupInfo
                    key={index}
                    currentAdGroupIndex={index}
                    currentAdGroup={adGroup}
                    setAdGroupInfo={cbAdGroupInfo}
                    isShow={Number(adGroupIndex) == index}
                    switchToTab={switchToTab}
                />
            ))}
        </div>
    );
};
