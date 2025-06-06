import { useEffect, useState } from "react";

import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { GGCampaignConfig } from "@/lib/types";
import { PlusIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdGroupData } from "@/lib/types-gg";
import { Button } from "@/components/ui/button";

export const AdGroupInfo = ({
    currentCampaign,
    setAdGroupInfo,
}: {
    currentCampaign: GGCampaignConfig | undefined;
    setAdGroupInfo: (adGroupInfo: AdGroupData) => void;
}) => {
    const [adGroupName, setAdGroupName] = useState("");
    const [headlines, setHeadlines] = useState<string[]>([]);
    const [descriptions, setDescriptions] = useState<string[]>([]);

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


    useEffect(() => {
        setAdGroupInfo({
            adGroupName,
            headlines,
            descriptions,
        });
    }, [adGroupName, headlines, descriptions]);

    useEffect(() => {
        console.log(currentCampaign);
    }, [currentCampaign])

    return (
        <div>
            <Separator className="my-2" />
            <DialogTitle>Ad Group #1</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="campaign_name" className="text-left">
                        Ad group name
                    </Label>
                    <Input
                        // disabled={action !== "create"}
                        id="name"
                        value={adGroupName}
                        className="col-span-3"
                        onChange={handleChangeName}
                    />
                </div>
                <Separator className="my-2" />
                <DialogTitle>Headlines</DialogTitle>
                <DialogDescription>
                    Each headline needs to be 30 characters or less
                </DialogDescription>
                {headlines.map((headline, index) => (
                    <div key={index} className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="campaign_name" className="text-left">
                            Headline #{index + 1}
                        </Label>
                        <Input
                            id={"headline_" + index}
                            value={headlines[index]}
                            className="col-span-3"
                            onChange={handleChangeHeadline}
                            maxLength={30}
                        />
                    </div>
                ))}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => addNewHeadline()}
                    className="ml-2"
                    disabled={headlines.length >= 5}
                >
                    <PlusIcon className="h-4 w-4" />New headline
                </Button>
                <Separator className="my-2" />
                <DialogTitle>Descriptions</DialogTitle>
                <DialogDescription>
                    Each description needs to be 90 characters or less
                </DialogDescription>
                {descriptions.map((description, index) => (
                    <div key={index} className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="campaign_name" className="text-left">
                            Descriptions #{index + 1}
                        </Label>
                        <Input
                            // disabled={action !== "create"}
                            id={"description_" + index}
                            value={descriptions[index]}
                            className="col-span-3"
                            onChange={handleChangeDescription}
                            maxLength={90}
                        />
                    </div>
                ))}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => addNewDescription()}
                    className="ml-2"
                    disabled={descriptions.length >= 5}
                >
                    <PlusIcon className="h-4 w-4" />New description
                </Button>
            </div>
        </div>
    );
};
