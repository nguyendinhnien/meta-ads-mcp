import { useEffect, useState } from "react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign, isArrayEqual } from "@/lib/utils";
import { AppConfig, CountryConfig, GGCampaignConfig, PageConfig } from "@/lib/types";
import { Check, CheckIcon, ChevronsUpDown } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { stat } from "fs";

export const GeneralInfo = ({
    // open,
    // action,
    // setOpen,
    // refreshCampaignList,
    currentCampaign,
    setGeneralInfo,
}: {
    // open: boolean,
    // action: string,
    // setOpen: (open: boolean) => void;
    // refreshCampaignList: () => void;
    currentCampaign: GGCampaignConfig | undefined;
    setGeneralInfo: (generalInfo: object) => void;
}) => {

    const {
        isLoading: isLoadingCampaign,
        isError: isErrorCampaign,
        createGGCampaign,
        updateGGCampaign,
    } = useApiGGCampaign();

    const CAMPAIGN_STATUS = {
        ENABLED: "ENABLED", // 2,
        PAUSED: "PAUSED", // 3,
    }
    const LOCATIONS = [
        { label: "Hanoi", value: "9073458" },
        { label: "Ho Chi Minh", value: "1012821" },
    ];
    const LANGUAGES = [
        { label: "English", value: "1000" },
        { label: "Vietnamese", value: "1014" },
        { label: "Spanish", value: "1003" },
    ]

    const [isUpdateCampaign, setIsUpdateCampaign] = useState(false);
    const [tab, setTab] = useState("general");

    const [fullCampaignName, setFullCampaignName] = useState("");
    const [packageName, setPackageName] = useState("");
    const [dailyBudget, setDailyBudget] = useState(0);
    const [targetCPA, setTargetCPA] = useState(0);
    const [allowSave, setAllowSave] = useState(true);
    const [status, setStatus] = useState(CAMPAIGN_STATUS.PAUSED);
    const [locationPositives, setLocationPositives] = useState<string[]>([]);
    const [locationNegatives, setLocationNegatives] = useState<string[]>([]);
    const [languagePositives, setLanguagePositives] = useState<string[]>([]);
    const [languageNegatives, setLanguageNegatives] = useState<string[]>([]);

    const updateAllowSave = () => {
        const dataValid = dailyBudget > 0 && fullCampaignName != "" && packageName != "" && targetCPA > 0 && status != "" &&
            (locationPositives.length > 0 || locationNegatives.length > 0) && (languagePositives.length > 0 || languageNegatives.length > 0);
        if (currentCampaign == undefined) {
            setAllowSave(dataValid);
        }
        else {
            const hasChange = dailyBudget != currentCampaign.dailyBudget || fullCampaignName != currentCampaign.campaignName
                || targetCPA != currentCampaign.targetCPA || packageName != currentCampaign.appId || status != currentCampaign.status
                || !isArrayEqual(locationPositives, currentCampaign.locations.positives) || !isArrayEqual(locationNegatives, currentCampaign.locations.negatives)
                || !isArrayEqual(languagePositives, currentCampaign.languages.positives);
            setAllowSave(dataValid && hasChange);
        }
    };

    const handleChangeTargetCPA = (e: any) => {
        setTargetCPA(e.target.value > 0 ? e.target.value : 0);
    };

    const handleChangeDailyBudget = (e: any) => {
        setDailyBudget(e.target.value > 0 ? e.target.value : 0);
    };

    const handleChangePackageName = (e: any) => {
        const pkgName = e.target.value;
        setPackageName(pkgName);
    };

    const handleChangeLocationPositives = (selected: string[]) => {
        setLocationPositives(selected);
        setLocationNegatives(locationNegatives.filter(loc => !selected.includes(loc)));
    };
    const handleChangeLocationNegatives = (selected: string[]) => {
        setLocationNegatives(selected);
        setLocationPositives(locationPositives.filter(loc => !selected.includes(loc)));
    };
    const handleChangeLanguagePositives = (selected: string[]) => {
        setLanguagePositives(selected);
        setLanguageNegatives(languageNegatives.filter(lang => !selected.includes(lang)));
    };
    const handleChangeLanguageNegatives = (selected: string[]) => {
        setLanguageNegatives(selected);
        setLanguagePositives(languagePositives.filter(lang => !selected.includes(lang)));
    };

    const handleChangeName = (e: any) => {
        const n = e.target.value;
        setFullCampaignName(n);
        // const nameParts = n.split("|") ?? [];
        // const nameFormatted = formatNameCampaign(nameParts);
        // if (nameFormatted.country == "") {
        //   setAllowSave(false);
        // } else {
        //   setAllowSave(true);
        // }
        // setAllowSave(true);
    };

    const handleChangeTab = (e: any) => {
        console.log(e);
        setTab(e);
    };

    const handleUpdate = () => {
        const createCampaign = async () => {
            const responseData = await createGGCampaign({
                fullCampaignName,
                packageName,
                dailyBudget,
                targetCPA,
                // status,
                locations: {
                    positives: locationPositives,
                    negatives: locationNegatives,
                },
                languages: {
                    positives: languagePositives,
                    negatives: languageNegatives,
                },
            });

            // console.log(responseData);
            // setOpen(false);
            // refreshCampaignList();
        };

        const updateCampaign = async () => {
            if (currentCampaign === undefined) return;
            const responseData = await updateGGCampaign({
                resourceName: currentCampaign.id,
                fullCampaignName,
                packageName,
                dailyBudget,
                targetCPA,
                status,
                locations: {
                    positives: locationPositives,
                    negatives: locationNegatives,
                },
                languages: {
                    positives: languagePositives,
                    negatives: languageNegatives,
                },
            });

            // console.log(responseData);
            // setOpen(false);
            // refreshCampaignList();
        };
        if (currentCampaign === undefined) {
            createCampaign();
        }
        else {
            updateCampaign();
        }
    };

    useEffect(() => {
        setIsUpdateCampaign(currentCampaign !== undefined);
    }, [currentCampaign]);

    useEffect(() => {
        updateAllowSave();
    }, [dailyBudget, packageName, fullCampaignName, targetCPA, status, locationPositives, locationNegatives, languagePositives, languageNegatives]);

    useEffect(() => {
        setDailyBudget(currentCampaign?.dailyBudget ?? 0);
        setTargetCPA(currentCampaign?.targetCPA ?? 0);
        setFullCampaignName(currentCampaign?.campaignName ?? "");
        setPackageName(currentCampaign?.appId ?? "");
        setStatus(currentCampaign?.status ?? CAMPAIGN_STATUS.PAUSED);
        setLocationPositives([...currentCampaign?.locations?.positives ?? []]);
        setLocationNegatives([...currentCampaign?.locations?.negatives ?? []]);
        setLanguagePositives([...currentCampaign?.languages?.positives ?? []]);
        setLanguageNegatives([...currentCampaign?.languages?.negatives ?? []]);
        console.log(currentCampaign);
    }, [currentCampaign])

    return (
        <div>
            <Separator className="my-2" />
            <DialogTitle>General</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="campaign_name" className="text-left">
                        Campaign Name
                    </Label>
                    <Input
                        // disabled={action !== "create"}
                        id="name"
                        value={fullCampaignName}
                        className="col-span-3"
                        onChange={handleChangeName}
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="app_id" className="text-left">
                        App ID
                    </Label>
                    <Input
                        disabled={currentCampaign !== undefined}
                        id="app_id"
                        value={packageName}
                        className="col-span-3"
                        onChange={handleChangePackageName}
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="daily_budget" className="text-left">
                        Daily budget
                    </Label>
                    <Input
                        id="daily_budget"
                        type="number"
                        value={dailyBudget}
                        className="col-span-3"
                        onChange={handleChangeDailyBudget}
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="target_cpa" className="text-left">
                        Target CPA
                    </Label>
                    <Input
                        id="target_cpa"
                        type="number"
                        value={targetCPA}
                        className="col-span-3"
                        onChange={handleChangeTargetCPA}
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="status" className="text-left">
                        Status
                    </Label>
                    <Select value={status} onValueChange={setStatus} name="status">
                        <SelectTrigger id="status" className="col-span-3" disabled={currentCampaign === undefined}>
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="PAUSED">Paused</SelectItem>
                            <SelectItem value="ENABLED">Enabled</SelectItem>
                            <SelectItem value="REMOVED" disabled>Removed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <Separator className="my-2" />
            <DialogTitle>Languages and Locations</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="locations" className="text-left">
                        Locations
                    </Label>
                    <MultiSelect
                        options={LOCATIONS}
                        values={locationPositives}
                        onChange={handleChangeLocationPositives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                LOCATIONS.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select locations"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="except_locations" className="text-left">
                        Exclude locations
                    </Label>
                    <MultiSelect
                        options={LOCATIONS}
                        values={locationNegatives}
                        onChange={handleChangeLocationNegatives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                LOCATIONS.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select locations"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="languages" className="text-left">
                        Languages
                    </Label>
                    <MultiSelect
                        options={LANGUAGES}
                        values={languagePositives}
                        onChange={handleChangeLanguagePositives}
                        placeholder="Select languages"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                LANGUAGES.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select languages"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
            </div>
        </div>
    );
};
