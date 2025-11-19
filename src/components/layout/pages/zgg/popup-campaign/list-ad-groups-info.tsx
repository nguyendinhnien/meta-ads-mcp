import React from "react";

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
    // Values
    adGroups,
    adGroupIndex,
    newGroupId,
    // Callbacks
    setAdGroups,
    setAdGroupIndex,
    setNewGroupId,
    addNewAdGroup,
    updateAdGroup,
    // Other props
    currentCampaign,
    libraryImages = [],
    libraryVideos = [],
    workspaceCode,
    adAccountId,
    onImageDataUpdate,
    onVideoDataUpdate,
    currentEditInputId,
    onEditInputIdComplete,
}: {
    // Values
    adGroups: GoogleAdGroupData[];
    adGroupIndex: string;
    newGroupId: number;
    // Callbacks
    setAdGroups: (value: GoogleAdGroupData[]) => void;
    setAdGroupIndex: (value: string) => void;
    setNewGroupId: (value: number) => void;
    addNewAdGroup: () => void;
    updateAdGroup: (index: number, adGroupInfo: GoogleAdGroupData) => void;
    // Other props
    currentCampaign: GoogleCampaignData | undefined;
    libraryImages?: any[];
    libraryVideos?: any[];
    workspaceCode: string;
    adAccountId: string;
    onImageDataUpdate: (images: any[]) => void;
    onVideoDataUpdate: (videos: any[]) => void;
    currentEditInputId?: string | undefined;
    onEditInputIdComplete?: () => void;
}) => {
    const SHOW_ALL = "-100";

    return (
        <div className="flex flex-col h-full min-h-0">
            <div className="flex-shrink-0 px-6 py-4">
                <div className="flex items-center gap-4">
                    <div className="flex-1">
                        <Select value={adGroupIndex} onValueChange={setAdGroupIndex} name="Ad group">
                            <SelectTrigger id="status" className="min-h-[40px] h-auto text-left">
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
                                            {/* {adGroup.adGroupName === "" ? "(new)" : adGroup.adGroupName} / {adGroup.ad.headlines.filter(headline => headline !== "").length + " headlines"} - {adGroup.ad.descriptions.filter(descrition => descrition !== "").length + " descriptions"} */}
                                            {adGroup.adGroupName === "" ? "(new)" : adGroup.adGroupName}
                                        </SelectItem>
                                    </div>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button
                        variant="ghost"
                        size="lg"
                        onClick={addNewAdGroup}
                        className="flex-shrink-0"
                        disabled={adGroups.length >= 5}
                    >
                        <PlusIcon className="h-4 w-4" />New group
                    </Button>
                </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
                {adGroups !== undefined && adGroupIndex !== "" && Number(adGroupIndex) >= 0 && Number(adGroupIndex) < adGroups.length && (
                    <div className="h-full">
                        <AdGroupInfo
                            currentAdGroupIndex={Number(adGroupIndex)}
                            currentAdGroup={adGroups[Number(adGroupIndex)]}
                            setAdGroupInfo={updateAdGroup}
                            isShow={true}
                            libraryImages={libraryImages}
                            libraryVideos={libraryVideos}
                            workspaceCode={workspaceCode}
                            adAccountId={adAccountId}
                            onImageDataUpdate={onImageDataUpdate}
                            onVideoDataUpdate={onVideoDataUpdate}
                            currentEditInputId={currentEditInputId}
                            onEditInputIdComplete={onEditInputIdComplete}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};
