import { useEffect, useState } from "react";

import { DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { GGCampaignConfig } from "@/lib/types";
import { CheckIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CircleIcon } from "lucide-react";
import { CampaignGeneralData, GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";
import { useKeys } from "@/providers/keys-provider";
import { getCountryOptions, getLanguageOptions } from "@/lib/gg-constants";

export const GeneralInfo = ({
    currentCampaign,
    setGeneralInfo,
}: {
    currentCampaign: GoogleCampaignData | undefined;
    setGeneralInfo: (generalInfo: CampaignGeneralData) => void;
}) => {
    const LOCATIONS = [
        { label: "Hanoi", value: "9073458" },
        { label: "Ho Chi Minh", value: "1012821" },
    ];
    const LANGUAGES = [
        { label: "English", value: "1000" },
        { label: "Vietnamese", value: "1014" },
        { label: "Spanish", value: "1003" },
    ]

    const [fullCampaignName, setFullCampaignName] = useState("");
    const [packageName, setPackageName] = useState("");
    const [dailyBudget, setDailyBudget] = useState(0);
    const [targetCPA, setTargetCPA] = useState(0);
    const [status, setStatus] = useState<GoogleStatus>(GoogleStatus.PAUSED);
    const [locationPositives, setLocationPositives] = useState<string[]>([]);
    const [locationNegatives, setLocationNegatives] = useState<string[]>([]);
    const [languagePositives, setLanguagePositives] = useState<string[]>([]);
    const [languageNegatives, setLanguageNegatives] = useState<string[]>([]);

    const { keys } = useKeys();
    const countries = keys.countries;
    // console.log(countries);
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
    const [countryOptions, setCountryOptions] = useState<MultiSelectOption[]>([]);
    const [languageOptions, setLanguageOptions] = useState<MultiSelectOption[]>([]);
    // Load options from centralized constants
    useEffect(() => {
        const loadOptions = () => {
            try {
                const countries = getCountryOptions();
                const languages = getLanguageOptions();
                if (countries.length > 0) {
                    setCountryOptions(countries);
                }

                if (languages.length > 0) {
                    setLanguageOptions(languages);
                }
            } catch (error) {
                console.error('Failed to load options from constants:', error);
            }
        };

        loadOptions();
    }, []);

    useEffect(() => {
        setGeneralInfo({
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
    }, [dailyBudget, packageName, fullCampaignName, targetCPA, status, locationPositives, locationNegatives, languagePositives, languageNegatives]);

    useEffect(() => {
        setDailyBudget(Number(currentCampaign?.campaignBudget.amountMicros ?? 0) / 1000000);
        setTargetCPA(Number(currentCampaign?.targetCpaMicros ?? 0) / 1000000);
        setFullCampaignName(currentCampaign?.name ?? "");
        setPackageName(currentCampaign?.appId ?? "");
        setStatus(currentCampaign?.status as GoogleStatus ?? GoogleStatus.PAUSED);
        setLocationPositives([...currentCampaign?.criteria?.locations ?? []]);
        setLocationNegatives([...currentCampaign?.criteria?.locationExcepts ?? []]);
        setLanguagePositives([...currentCampaign?.criteria?.languages ?? []]);
        setLanguageNegatives([]);
        console.log(currentCampaign);
    }, [currentCampaign])

    return (
        <div>
            <Separator className="my-2" />
            <DialogTitle>General</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="campaign_name" className="text-left">
                        Campaign name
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
                    <Select value={status as GoogleStatus} onValueChange={(value) => setStatus(value as GoogleStatus)} name="status">
                        <SelectTrigger id="status" className="col-span-3" disabled={currentCampaign === undefined}>
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={GoogleStatus.PAUSED}>
                                <CircleIcon
                                    className="text-yellow-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Paused
                            </SelectItem>
                            <SelectItem value={GoogleStatus.ENABLED}>
                                <CircleIcon
                                    className="text-green-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Enabled
                            </SelectItem>
                            <SelectItem value={GoogleStatus.REMOVED} disabled>
                                <CircleIcon
                                    className="text-grey-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Removed
                            </SelectItem>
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
                        options={countryOptions}
                        values={locationPositives}
                        onChange={handleChangeLocationPositives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                countryOptions.filter(status => selected.includes(status.value))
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
                        options={countryOptions}
                        values={locationNegatives}
                        onChange={handleChangeLocationNegatives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                countryOptions.filter(status => selected.includes(status.value))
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
                        options={languageOptions}
                        values={languagePositives}
                        onChange={handleChangeLanguagePositives}
                        placeholder="Select languages"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                languageOptions.filter(status => selected.includes(status.value))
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
