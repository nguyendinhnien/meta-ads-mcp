"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Edit2Icon, PlusIcon, TrashIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { CountryLanguageDrawer } from "./drawer";
import { getCountryNamesByIds, getLanguageNamesByIds, getAppOptions, getGameOptions } from '@/lib/gg-constants';
import { useKeys } from "@/providers/keys-provider";
import { Checkbox } from "@/components/ui/checkbox";

// Step 1: Campaign Information
export const CampaignInformation: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || "",
        criteria: initialData?.criteria || [] as {
            countryPositives: { label: string, value: string }[];
            countryNegatives: { label: string, value: string }[];
            languagePositives: { label: string, value: string }[];
            languageNegatives: { label: string, value: string }[];
        }[],
        game: initialData?.game || "",
        app: initialData?.app || "",
        startDate: initialData?.startDate || new Date().toISOString().split('T')[0], // Default to today
        endDate: initialData?.endDate || "",
        endDateEnabled: initialData?.endDateEnabled || false,
        product: initialData?.product || "",
        fullCampaignName: initialData?.fullCampaignName || "",
        appsflyer: initialData?.appsflyer || false,
    });
    
    const { keys, setKeys } = useKeys();
    const userInfo = keys.userInfo;
    const workspace = keys.workspace;
    const games = (keys?.games ?? []).map(game => ({ label: game.appName, value: game.appNameID }));
    const getStoreIdFromUrl = (url: string, platform: string) => {
        if (platform === 'iOS') {
            const match = url.match(/id(\d+)/);
            return match ? match[1] : "";
        } else if (platform === 'Android') {
            const match = url.match(/id=([a-zA-Z0-9_.]+)/);
            return match ? match[1] : "";
        }
        return "";
    };
    const apps = (keys?.apps ?? []).map(app => ({
        label: app.name,
        id_app: app.appCode,
        value: getStoreIdFromUrl(app.storeUrl, app.platform),
        platform: app.platform,
        icon_app: app.logoUrl,
    })) || [];
    const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];
    const filteredGames = games.filter(game => userManageGames?.includes(game.value)).map(game => ({ label: game.value + " - " + game.label, value: game.value }));
    // State for app options from cache
    const [appOptions, setAppOptions] = useState<Array<{ label: string, value: string, packageName?: string, platform?: string, icon_app?: string }>>([]);

    // State for game options from cache
    const [gameOptions, setGameOptions] = useState<Array<{ label: string, value: string }>>([]);
    const [filteredGameOptions, setFilteredGameOptions] = useState<Array<{ label: string, value: string }>>([]);

    const productOptions = [
        { label: "ZingPlay Sea", value: "S|097" },
        { label: "ZingPlay Non-Card Games", value: "B|202" },
        { label: "ZingPlay Card Games", value: "A|116" },
        { label: "GST Game 1", value: "C|156" },
        { label: "GST Game 2", value: "C|085" },
        { label: "BCO", value: "T|698" },
    ];

    // Load app options from cache
    React.useEffect(() => {
        const loadAppOptions = () => {
            try {
                const apps = getAppOptions();
                if (apps.length > 0) {
                    setAppOptions(apps);
                }
            } catch (error) {
                console.error('Failed to load app options from constants:', error);
            }
        };

        loadAppOptions();
    }, []);

    // Load game options from cache
    React.useEffect(() => {
        // setFilteredGameOptions(games); // Initialize filtered games with all games
        setFilteredGameOptions(filteredGames);
    }, []);

    // Update fullCampaignName when initialData changes or when component mounts
    React.useEffect(() => {
        if (initialData && (initialData.product || initialData.game || initialData.app || initialData.name || initialData.startDate)) {
            const updatedData = updateFullCampaignName(initialData);
            // Only call onDataChange if the data has actually changed
            if (JSON.stringify(updatedData) !== JSON.stringify(initialData)) {
                onDataChange(updatedData);
            }
        }
    }, [initialData]);

    // Update criteriaList when initialData.criteria changes
    React.useEffect(() => {
        if (initialData?.criteria) {
            setCriteriaList(initialData.criteria);
        }
    }, [initialData?.criteria]);

    const updateFullCampaignName = (newData: any) => {
        // Determine Device based on app type
        const device = /^\d+$/.test(newData?.app) ? "IOS" : "AND";
        // Get AppNameID from app value
        const appNameID = games.find(game => game.label === newData?.game)?.value;
        // Get start date
        const startDate = newData?.startDate || "";
        // Get custom name
        const customName = newData?.name || "";
        const fullCampaignName = `${newData.product}||${device}|IN|${appNameID}||${startDate}|VN||${customName}`;
        const updatedData = { ...newData, fullCampaignName };
        setFormData(updatedData);
        console.log("fullCampaignName", fullCampaignName);
        return updatedData;
    };



    const handleChange = (field: string, value: any) => {
        const newData = { ...formData, [field]: value };
        // setFormData(newData);
        const updatedData = updateFullCampaignName(newData);
        onDataChange(updatedData);
    };

    const [drawerOpen, setDrawerOpen] = useState(false);
    // Track which criteria is being edited (null for new)
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    // Criteria state as array
    const [criteriaList, setCriteriaList] = useState<{
        countryPositives: { label: string, value: string }[];
        countryNegatives: { label: string, value: string }[];
        languagePositives: { label: string, value: string }[];
        languageNegatives: { label: string, value: string }[];
    }[]>(initialData?.criteria || []);

    // For drawer, show current editing or blank
    const currentDrawerCriteria =
        editingIndex !== null && criteriaList[editingIndex]
            ? criteriaList[editingIndex]
            : { countryPositives: [], countryNegatives: [], languagePositives: [], languageNegatives: [] };

    // Handler for drawer submission
    const handleSubmitCriteria = (newCriteria: {
        countryPositives: { label: string, value: string }[];
        countryNegatives: { label: string, value: string }[];
        languagePositives: { label: string, value: string }[];
        languageNegatives: { label: string, value: string }[];
    }) => {
        if (editingIndex !== null) {
            // Edit existing
            setCriteriaList((prev) => prev.map((c, i) => (i === editingIndex ? newCriteria : c)));
        } else {
            // Add new
            setCriteriaList((prev) => [...prev, newCriteria]);
        }
        setEditingIndex(null);

        // Update formData with new criteria
        const updatedCriteria = editingIndex !== null
            ? criteriaList.map((c, i) => (i === editingIndex ? newCriteria : c))
            : [...criteriaList, newCriteria];

        handleChange("criteria", updatedCriteria);
    };

    // Remove criteria
    const handleRemoveCriteria = (idx: number) => {
        const updatedCriteria = criteriaList.filter((_, i) => i !== idx);
        setCriteriaList(updatedCriteria);
        handleChange("criteria", updatedCriteria);
    };

    // Edit criteria
    const handleEditCriteria = (idx: number) => {
        setEditingIndex(idx);
        setDrawerOpen(true);
    };

    // Open drawer for new
    const handleOpenDrawerNew = () => {
        setEditingIndex(null);
        setDrawerOpen(true);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Badge variant="default" className="w-fit text-lg">
                    {formData.fullCampaignName || "N/A"}
                </Badge>
            </div> */}

            {/* <div>
                <Label htmlFor="campaign-name" className={isFieldError("Campaign name") ? "text-red-500" : ""}>
                    Custom Name {isFieldError("Campaign name") && <span className="text-red-500">*</span>}
                </Label>
                <Input
                    id="campaign-name"
                    placeholder="Enter custom campaign name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className={isFieldError("Campaign name") ? "border-red-500 focus-visible:ring-red-500" : ""}
                />
                {isFieldError("Campaign name") && (
                    <p className="text-sm text-red-500 mt-1">Campaign name is required</p>
                )}
            </div> */}

            <div>
                <div className="flex items-center justify-between mb-2">
                    <Label className={isFieldError("Criteria") ? "text-red-500" : ""}>
                        Language & Location {isFieldError("Criteria") && <span className="text-red-500">*</span>}
                    </Label>
                    <Button variant="outline" onClick={handleOpenDrawerNew}>
                        <PlusIcon className="w-4 h-4" /> New Language & Location
                    </Button>
                </div>
                {isFieldError("Criteria") && (
                    <p className="text-sm text-red-500 mb-2">At least one criteria is required</p>
                )}
                {/* Criteria Table */}
                <div className="mt-6">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID</TableHead>
                                <TableHead>Include Countries</TableHead>
                                <TableHead>Exclude Countries</TableHead>
                                <TableHead>Languages</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {criteriaList.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center">No criteria added</TableCell>
                                </TableRow>
                            ) : (
                                criteriaList.map((c, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell>{idx + 1}</TableCell>
                                        <TableCell>{c.countryPositives.length > 0 ? c.countryPositives.map(item => item.label).join(", ") : '-'}</TableCell>
                                        <TableCell>{c.countryNegatives.length > 0 ? c.countryNegatives.map(item => item.label).join(", ") : '-'}</TableCell>
                                        <TableCell>{c.languagePositives.length > 0 ? c.languagePositives.map(item => item.label).join(", ") : '-'}</TableCell>
                                        <TableCell className="pl-0">
                                            <div className="flex justify-end items-center gap-3">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleEditCriteria(idx)}>
                                                                <Edit2Icon className="w-1 h-1" />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Edit</TooltipContent>
                                                    </Tooltip>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleRemoveCriteria(idx)}>
                                                                <TrashIcon className="w-1 h-1" />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Remove</TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
                <CountryLanguageDrawer
                    open={drawerOpen}
                    onOpenChange={setDrawerOpen}
                    countryPositives={currentDrawerCriteria.countryPositives}
                    countryNegatives={currentDrawerCriteria.countryNegatives}
                    languagePositives={currentDrawerCriteria.languagePositives}
                    languageNegatives={currentDrawerCriteria.languageNegatives}
                    onChangeCountryPositives={(selected) => {
                        const updatedCriteria = { ...currentDrawerCriteria, countryPositives: selected };
                        if (editingIndex !== null) {
                            setCriteriaList(prev => prev.map((c, i) => i === editingIndex ? updatedCriteria : c));
                        }
                    }}
                    onChangeCountryNegatives={(selected) => {
                        const updatedCriteria = { ...currentDrawerCriteria, countryNegatives: selected };
                        if (editingIndex !== null) {
                            setCriteriaList(prev => prev.map((c, i) => i === editingIndex ? updatedCriteria : c));
                        }
                    }}
                    onChangeLanguagePositives={(selected) => {
                        const updatedCriteria = { ...currentDrawerCriteria, languagePositives: selected };
                        if (editingIndex !== null) {
                            setCriteriaList(prev => prev.map((c, i) => i === editingIndex ? updatedCriteria : c));
                        }
                    }}
                    onChangeLanguageNegatives={(selected) => {
                        const updatedCriteria = { ...currentDrawerCriteria, languageNegatives: selected };
                        if (editingIndex !== null) {
                            setCriteriaList(prev => prev.map((c, i) => i === editingIndex ? updatedCriteria : c));
                        }
                    }}
                    onSubmitCriteria={handleSubmitCriteria}
                    mode={editingIndex === null ? 'add' : 'edit'}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="game" className={isFieldError("Game") ? "text-red-500" : ""}>
                        Game {isFieldError("Game") && <span className="text-red-500">*</span>}
                    </Label>
                    <Select value={formData.game} onValueChange={(value) => handleChange("game", value)}>
                        <SelectTrigger className={isFieldError("Game") ? "border-red-500 focus-visible:ring-red-500" : ""}>
                            <SelectValue placeholder="Select game" />
                        </SelectTrigger>
                        <SelectContent>
                            <div className="p-2 border-b">
                                <Input
                                    placeholder="Search games..."
                                    className="h-8 text-sm"
                                    onChange={(e) => {
                                        const searchTerm = e.target.value.toLowerCase();
                                        if (searchTerm === '') {
                                            setFilteredGameOptions(filteredGames);
                                        } else {
                                            const filtereds = filteredGames.filter(game =>
                                                game.label.toLowerCase().startsWith(searchTerm)
                                            );
                                            setFilteredGameOptions(filtereds);
                                        }
                                    }}
                                />
                            </div>
                            {filteredGameOptions.length > 0 ? (
                                filteredGameOptions.map((game) => (
                                    <SelectItem key={game.value} value={game.label}>
                                        <div className="flex items-center gap-2">
                                            {/* <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                                                {game.label.charAt(0).toUpperCase()}
                                            </div> */}
                                            <span className="flex-1">{game.label}</span>
                                        </div>
                                    </SelectItem>
                                ))
                            ) : (
                                // Fallback options if no cached data
                                <div className="p-4 text-center text-muted-foreground">
                                    No game found
                                </div>
                            )}
                        </SelectContent>
                    </Select>
                    {isFieldError("Game") && (
                        <p className="text-sm text-red-500 mt-1">Game selection is required</p>
                    )}
                </div>
                <div>
                    <Label htmlFor="app" className={isFieldError("App") ? "text-red-500" : ""}>
                        <span className="">
                            <Checkbox
                                id="appsflyer"
                                className="bg-secondary/10 mr-2"
                                checked={formData.appsflyer}
                                onCheckedChange={(checked) => handleChange("appsflyer", Boolean(checked))}
                            />
                            <Label htmlFor="appsflyer">
                                (Appsflyer)
                            </Label>
                        </span>
                        <span>{' - '}</span> App {isFieldError("App") && <span className="text-red-500">*</span>}
                    </Label>
                    <Select value={formData.app} onValueChange={(value) => handleChange("app", value)}>
                        <SelectTrigger className={isFieldError("App") ? "border-red-500 focus-visible:ring-red-500" : ""}>
                            <SelectValue placeholder="Select app" />
                        </SelectTrigger>
                        <SelectContent>
                            {apps.length > 0 ? (
                                // console.log(appOptions),
                                apps.map((app) => (
                                    <SelectItem key={app.value} value={app.value}>
                                        <div className="flex items-center gap-2">
                                            {/* {app.icon_app && (
                                                <img
                                                    src={app.icon_app}
                                                    alt={`${app.label} logo`}
                                                    className="w-6 h-6 rounded object-cover"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                    }}
                                                />
                                            )} */}
                                            {app.platform && (
                                                <span className="text-xs px-2 py-1 rounded-full bg-muted w-12 text-center">
                                                    {app.platform === 'Android' ? 'AND' : app.platform === 'iOS' ? 'IOS' : app.platform}
                                                </span>
                                            )}
                                            <span className="flex-1">{app.label}</span>
                                        </div>
                                    </SelectItem>
                                ))
                            ) : (
                                    <div className="p-4 text-center text-muted-foreground">
                                        No app found
                                    </div>
                            )}
                        </SelectContent>
                    </Select>
                    {isFieldError("App") && (
                        <p className="text-sm text-red-500 mt-1">App selection is required</p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="product" className={isFieldError("Product") ? "text-red-500" : ""}>
                        Product {isFieldError("Product") && <span className="text-red-500">*</span>}
                    </Label>
                    <Select value={formData.product} onValueChange={(value) => handleChange("product", value)}>
                        <SelectTrigger className={isFieldError("Product") ? "border-red-500 focus-visible:ring-red-500" : ""}>
                            <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                            {productOptions.map((product) => (
                                    <SelectItem key={product.value} value={product.value}>
                                        <div className="flex items-center gap-2">
                                            <span className="flex-1">{product.label}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                        </SelectContent>
                    </Select>
                    {isFieldError("Product") && (
                        <p className="text-sm text-red-500 mt-1">Product is required</p>
                    )}
                </div>
                <div>
                    <Label htmlFor="start-date" className={isFieldError("Start date") ? "text-red-500" : ""}>
                        Start Date {isFieldError("Start date") && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                        id="start-date"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => handleChange("startDate", e.target.value)}
                        className={isFieldError("Start date") ? "border-red-500 focus-visible:ring-red-500" : ""}
                    />
                    {isFieldError("Start date") && (
                        <p className="text-sm text-red-500 mt-1">Start date is required</p>
                    )}
                </div>
                {/* <div>
                    <div className="flex items-center space-x-2 mb-2">
                        <Checkbox
                            id="appsflyer"
                            className="bg-secondary/10"
                            checked={formData.appsflyer}
                            onCheckedChange={(checked) => handleChange("appsflyer", Boolean(checked))}
                        />
                        <Label htmlFor="appsflyer">
                            Appsflyer
                        </Label>
                    </div>
                </div> */}

                {/* <div>
                    <div className="flex items-center space-x-2 mb-2">
                        <Checkbox
                            id="end-date-enabled"
                            checked={formData.endDateEnabled}
                            onCheckedChange={(checked) => handleChange("endDateEnabled", checked)}
                        />
                        <Label htmlFor="end-date-enabled">Set End Date</Label>
                    </div>
                    <Input
                        id="end-date"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => handleChange("endDate", e.target.value)}
                        disabled={!formData.endDateEnabled}
                        className={!formData.endDateEnabled ? "opacity-50" : ""}
                    />
                </div> */}
            </div>
        </div>
    );
};
