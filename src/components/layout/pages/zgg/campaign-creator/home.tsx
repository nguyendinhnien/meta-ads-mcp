"use client";

import React, { useState, Suspense, useEffect } from "react";
import { Step, StepConfig } from "./step";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { CountryLanguageDrawer } from "./drawer";
import { DrawerBudgetBidding } from "./drawerBudgetBidding";
import { DrawerCreative } from "./drawerCreative";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Edit2Icon, PlusIcon, TrashIcon, SmartphoneIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { GoogleCampaignData, GoogleStatus, GoogleCampaignPlatform } from "@/lib/types-gg";
import { getCountryNamesByIds, getLanguageNamesByIds, getAppOptions, getAppNameById, getGameOptions } from '@/lib/gg-constants';
import { useRouter, useSearchParams } from "next/navigation";
import { ImageIcon } from "lucide-react";

// Step 1: Campaign Information
const CampaignInformation: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || "",
        criteria: initialData?.criteria || [] as {
            countryPositives: string[];
            countryNegatives: string[];
            languagePositives: string[];
            languageNegatives: string[];
        }[],
        game: initialData?.game || "",
        app: initialData?.app || "",
        startDate: initialData?.startDate || new Date().toISOString().split('T')[0], // Default to today
        endDate: initialData?.endDate || "",
        endDateEnabled: initialData?.endDateEnabled || false
    });

    // State for app options from cache
    const [appOptions, setAppOptions] = useState<Array<{ label: string, value: string, packageName?: string, platform?: string, icon_app?: string }>>([]);

    // State for game options from cache
    const [gameOptions, setGameOptions] = useState<Array<{ label: string, value: string }>>([]);
    const [filteredGameOptions, setFilteredGameOptions] = useState<Array<{ label: string, value: string }>>([]);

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
        const loadGameOptions = () => {
            try {
                const games = getGameOptions();
                if (games.length > 0) {
                    setGameOptions(games);
                    setFilteredGameOptions(games); // Initialize filtered games with all games
                }
            } catch (error) {
                console.error('Failed to load game options from constants:', error);
            }
        };

        loadGameOptions();
    }, []);

    const handleChange = (field: string, value: any) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    const [drawerOpen, setDrawerOpen] = useState(false);
    // Track which criteria is being edited (null for new)
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    // Criteria state as array
    const [criteriaList, setCriteriaList] = useState<{
        countryPositives: string[];
        countryNegatives: string[];
        languagePositives: string[];
        languageNegatives: string[];
    }[]>(initialData?.criteria || []);

    // For drawer, show current editing or blank
    const currentDrawerCriteria =
        editingIndex !== null && criteriaList[editingIndex]
            ? criteriaList[editingIndex]
            : { countryPositives: [], countryNegatives: [], languagePositives: [], languageNegatives: [] };

    // Handler for drawer submission
    const handleSubmitCriteria = (newCriteria: typeof currentDrawerCriteria) => {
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
            <div>
                <Label htmlFor="campaign-name" className={isFieldError("Campaign name") ? "text-destructive" : ""}>
                    Custom Name {isFieldError("Campaign name") && <span className="text-destructive">*</span>}
                </Label>
                <Input
                    id="campaign-name"
                    placeholder="Enter custom campaign name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className={isFieldError("Campaign name") ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {isFieldError("Campaign name") && (
                    <p className="text-sm text-destructive mt-1">Campaign name is required</p>
                )}
            </div>

            <div>
                <div className="flex items-center justify-between mb-2">
                    <Label className={isFieldError("Criteria") ? "text-destructive" : ""}>
                        Language & Location {isFieldError("Criteria") && <span className="text-destructive">*</span>}
                    </Label>
                    <Button variant="outline" onClick={handleOpenDrawerNew}>
                        <PlusIcon className="w-4 h-4" /> New Language & Location
                    </Button>
                </div>
                {isFieldError("Criteria") && (
                    <p className="text-sm text-destructive mb-2">At least one criteria is required</p>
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
                                        <TableCell>{c.countryPositives.length > 0 ? getCountryNamesByIds(c.countryPositives).join(", ") : '-'}</TableCell>
                                        <TableCell>{c.countryNegatives.length > 0 ? getCountryNamesByIds(c.countryNegatives).join(", ") : '-'}</TableCell>
                                        <TableCell>{c.languagePositives.length > 0 ? getLanguageNamesByIds(c.languagePositives).join(", ") : '-'}</TableCell>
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
                    onChangeCountryPositives={() => { }}
                    onChangeCountryNegatives={() => { }}
                    onChangeLanguagePositives={() => { }}
                    onChangeLanguageNegatives={() => { }}
                    onSubmitCriteria={handleSubmitCriteria}
                    mode={editingIndex === null ? 'add' : 'edit'}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="app" className={isFieldError("App") ? "text-destructive" : ""}>
                        App {isFieldError("App") && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={formData.app} onValueChange={(value) => handleChange("app", value)}>
                        <SelectTrigger className={isFieldError("App") ? "border-destructive focus-visible:ring-destructive" : ""}>
                            <SelectValue placeholder="Select app" />
                        </SelectTrigger>
                        <SelectContent>
                            {appOptions.length > 0 ? (
                                // console.log(appOptions),
                                appOptions.map((app) => (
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
                        <p className="text-sm text-destructive mt-1">App selection is required</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="game" className={isFieldError("Game") ? "text-destructive" : ""}>
                        Game {isFieldError("Game") && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={formData.game} onValueChange={(value) => handleChange("game", value)}>
                        <SelectTrigger className={isFieldError("Game") ? "border-destructive focus-visible:ring-destructive" : ""}>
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
                                            setFilteredGameOptions(gameOptions);
                                        } else {
                                            const filteredGames = gameOptions.filter(game =>
                                                game.label.toLowerCase().startsWith(searchTerm)
                                            );
                                            setFilteredGameOptions(filteredGames);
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
                        <p className="text-sm text-destructive mt-1">Game selection is required</p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="start-date" className={isFieldError("Start date") ? "text-destructive" : ""}>
                        Start Date {isFieldError("Start date") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="start-date"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => handleChange("startDate", e.target.value)}
                        className={isFieldError("Start date") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Start date") && (
                        <p className="text-sm text-destructive mt-1">Start date is required</p>
                    )}
                </div>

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

// Step 2: Budget & Bidding
const BudgetAndBidding: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [budgetBiddingList, setBudgetBiddingList] = useState<any[]>(initialData?.budgetBiddingList || []);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Helper function to convert values to display labels
    const getDisplayLabel = (value: string, type: string) => {
        switch (type) {
            case 'performanceGoal':
                switch (value) {
                    case 'install': return 'Install';
                    case 'in_app_actions': return 'In-app actions';
                    case 'in_app_action_value': return 'In-app action value';
                    default: return value;
                }
            case 'installVolumeTracking':
                switch (value) {
                    case 'google_play': return 'Google Play';
                    case 'firebase': return 'Firebase';
                    case 'appsflyer': return 'Appsflyer';
                    default: return value;
                }
            case 'userTarget':
                switch (value) {
                    case 'all_users': return 'All Users';
                    case 'inapp_actions': return 'User likely to perform an in-app action';
                    default: return value;
                }
            default:
                return value;
        }
    };

    const handleSubmitBudgetBidding = (newData: any) => {
        const updatedList = [...budgetBiddingList, newData];
        setBudgetBiddingList(updatedList);
        onDataChange({ budgetBiddingList: updatedList });
    };

    const handleRemoveBudgetBidding = (id: string) => {
        const updatedList = budgetBiddingList.filter(item => item.id !== id);
        setBudgetBiddingList(updatedList);
        onDataChange({ budgetBiddingList: updatedList });
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
                <Label className={isFieldError("Budget & Bidding") ? "text-destructive" : ""}>
                    Budget & Bidding {isFieldError("Budget & Bidding") && <span className="text-destructive">*</span>}
                </Label>
                <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                    <PlusIcon className="w-4 h-4" /> Create Budget
                </Button>
            </div>
            {isFieldError("Budget & Bidding") && (
                <p className="text-sm text-destructive mb-2">At least one budget & bidding configuration is required</p>
            )}

            {/* Budget & Bidding Table */}
            <div className="mt-6">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Budget</TableHead>
                            <TableHead>Bidding</TableHead>
                            <TableHead>Performance Goal</TableHead>
                            <TableHead>Install Volume Tracking</TableHead>
                            <TableHead>User Target</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {budgetBiddingList.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center">No budget & bidding configurations added</TableCell>
                            </TableRow>
                        ) : (
                            budgetBiddingList.map((item, index) => (
                                <TableRow key={item.id}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>{item.budget || '-'}</TableCell>
                                    <TableCell>{item.bidding || '-'}</TableCell>
                                    <TableCell>{getDisplayLabel(item.performanceGoal, 'performanceGoal') || '-'}</TableCell>
                                    <TableCell>{getDisplayLabel(item.installVolumeTracking, 'installVolumeTracking') || '-'}</TableCell>
                                    <TableCell>{getDisplayLabel(item.userTarget, 'userTarget') || '-'}</TableCell>
                                    <TableCell className="pl-0">
                                        <div className="flex justify-end items-center gap-3">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleRemoveBudgetBidding(item.id)}>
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

            <DrawerBudgetBidding
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                onSubmit={handleSubmitBudgetBidding}
            />
        </div>
    );
};

// Step 3: Ad Creative
const AdCreative: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [creativeList, setCreativeList] = useState<any[]>(initialData?.creativeList || []);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingCreative, setEditingCreative] = useState<any>(null);
    const [drawerMode, setDrawerMode] = useState<'add' | 'edit'>('add');

    const handleSubmitCreative = (newData: any) => {
        if (drawerMode === 'edit' && editingCreative) {
            // Update existing creative
            const updatedList = creativeList.map(item =>
                item.id === editingCreative.id ? newData : item
            );
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        } else {
            // Add new creative
            const updatedList = [...creativeList, newData];
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        }
    };

    const handleRemoveCreative = (id: string) => {
        const updatedList = creativeList.filter(item => item.id !== id);
        setCreativeList(updatedList);
        onDataChange({ creativeList: updatedList });
    };

    const handleEditCreative = (creative: any) => {
        setEditingCreative(creative);
        setDrawerMode('edit');
        setDrawerOpen(true);
    };

    const handleOpenDrawerNew = () => {
        setEditingCreative(null);
        setDrawerMode('add');
        setDrawerOpen(true);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
                <Label className={isFieldError("Ad Creative") ? "text-destructive" : ""}>
                    Ad Creative {isFieldError("Ad Creative") && <span className="text-destructive">*</span>}
                </Label>
                <Button variant="outline" onClick={handleOpenDrawerNew}>
                    <PlusIcon className="w-4 h-4" /> Create Creative
                </Button>
            </div>
            {isFieldError("Ad Creative") && (
                <p className="text-sm text-destructive mb-2">At least one creative configuration is required</p>
            )}

            {/* Creative Table */}
            <div className="mt-6">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Ad Group Name</TableHead>
                            <TableHead>Headlines</TableHead>
                            <TableHead>Descriptions</TableHead>
                            <TableHead>Images</TableHead>
                            <TableHead>Videos</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {creativeList.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center">No creative configurations added</TableCell>
                            </TableRow>
                        ) : (
                            creativeList.map((item, index) => (
                                <TableRow key={item.id}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>{item.adGroupName}</TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {item.headlines?.slice(0, 2).map((headline: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={headline}>
                                                    {headline}
                                                </div>
                                            ))}
                                            {item.headlines?.length > 2 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{item.headlines.length - 2} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {item.descriptions?.slice(0, 1).map((desc: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={desc}>
                                                    {desc}
                                                </div>
                                            ))}
                                            {item.descriptions?.length > 1 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{item.descriptions.length - 1} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {item.images?.length > 0 ? (
                                                item.images.slice(0, 3).map((imageData: any, imgIndex: number) => {
                                                    // Handle both old and new format
                                                    const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                                                    const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                                                    return (
                                                        <TooltipProvider key={imgIndex}>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                                                        {imageUrl ? (
                                                                            <img
                                                                                src={imageUrl}
                                                                                alt={`Image ${imgIndex + 1}`}
                                                                                className="w-full h-full object-cover"
                                                                                onError={(e) => {
                                                                                    e.currentTarget.style.display = 'none';
                                                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                                                }}
                                                                            />
                                                                        ) : null}
                                                                        <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                                                            <div>
                                                                                <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                                                <span className="text-[8px] leading-none">
                                                                                    {resourceName && resourceName.length > 8 ? resourceName.substring(0, 8) + '...' : resourceName || 'No name'}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top" className="max-w-xs bg-white">
                                                                    <div className="text-center">
                                                                        {imageUrl && (
                                                                            <div className="mt-2">
                                                                                <img
                                                                                    src={imageUrl}
                                                                                    alt={`Preview ${imgIndex + 1}`}
                                                                                    className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    );
                                                })
                                            ) : (
                                                <div className="text-sm text-muted-foreground">No images</div>
                                            )}
                                            {item.images?.length > 3 && (
                                                <div className="w-12 h-12 bg-gray-200 rounded border flex items-center justify-center">
                                                    <span className="text-xs font-medium text-gray-600">
                                                        +{item.images.length - 3}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm">
                                            {item.videos?.length || 0} videos
                                        </div>
                                    </TableCell>
                                    <TableCell className="pl-0">
                                        <div className="flex justify-end items-center gap-3">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleEditCreative(item)}>
                                                            <Edit2Icon className="w-1 h-1" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Edit</TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleRemoveCreative(item.id)}>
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

            <DrawerCreative
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                onSubmit={handleSubmitCreative}
                editData={editingCreative}
                mode={drawerMode}
            />
        </div>
    );
};

// Step 4: Review and Confirm
const ReviewAndConfirm: React.FC<{ campaignData: any; combinations: any[]; onToggleCombination: (id: string, enabled: boolean) => void; combinationStates: { [key: string]: boolean }; setCampaignData: (data: any) => void }> = ({ campaignData, combinations, onToggleCombination, combinationStates, setCampaignData }) => {
    // Helper function to convert values to display labels (reusing from Budget & Bidding)
    const getDisplayLabel = (value: string, type: string) => {
        switch (type) {
            case 'performanceGoal':
                switch (value) {
                    case 'install': return 'Install';
                    case 'in_app_actions': return 'In-app actions';
                    case 'in_app_action_value': return 'In-app action value';
                    default: return value;
                }
            case 'installVolumeTracking':
                switch (value) {
                    case 'google_play': return 'Google Play';
                    case 'firebase': return 'Firebase';
                    case 'appsflyer': return 'Appsflyer';
                    default: return value;
                }
            case 'userTarget':
                switch (value) {
                    case 'all_users': return 'All Users';
                    case 'inapp_actions': return 'User likely to perform an in-app action';
                    default: return value;
                }
            default:
                return value;
        }
    };

    const isLastCreativeSetActive = (creativeList: any[], creative: any, combo: any) => {
        const res = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true).length === 1;
        console.log(res);
        return res;
    };

    const updateComboEnabled = React.useCallback((creativeList: any[], combo: any) => {
        const enabledCreatives = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true);
        const hasEnabledCreatives = enabledCreatives.length > 0;

        // If no creatives are enabled for this combo, disable the combo
        if (!hasEnabledCreatives) {
            console.log("No enabled creatives for combo, disabling combo:", combo.id);
            onToggleCombination(combo.id, false);
        } else {
            // If there are enabled creatives, ensure the combo is enabled
            if (!combinationStates[combo.id]) {
                console.log("Enabled creatives found for combo, enabling combo:", combo.id);
                onToggleCombination(combo.id, true);
            }
        }
    }, [combinationStates, onToggleCombination]);

    return (
        <div className="space-y-6">
            {/* Summary Stats */}
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <Badge variant="outline">
                            languages & locations | {campaignData.campaignInfo?.criteria?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            budgets | {campaignData.budgetBidding?.budgetBiddingList?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            creatives | {campaignData.creative?.creativeList?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            game | {campaignData.campaignInfo?.game || "N/A"}
                        </Badge>
                        <Badge variant="outline">
                            app | {campaignData.campaignInfo?.app || "N/A"}
                        </Badge>
                    </div>

                    {/* Campaign Combinations Table */}
                    <div className="mt-6">
                        <h4 className="text-sm font-medium mb-3">Campaign Combinations</h4>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Enable</TableHead>
                                    <TableHead>Campaign Name</TableHead>
                                    <TableHead>Language & Location</TableHead>
                                    <TableHead>Budget Config</TableHead>
                                    <TableHead>Creative Set</TableHead>
                                    {/* <TableHead>Creative</TableHead> */}
                                    {/* <TableHead>Description</TableHead> */}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {combinations.map((combo) => (
                                    <TableRow key={combo.id}>
                                        <TableCell>
                                            <Switch
                                                checked={combinationStates[combo.id] ?? true}
                                                onCheckedChange={(checked) => onToggleCombination(combo.id, checked)}
                                            />
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {combo.fullCampaignName || `Campaign #${combo.id}`}
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {/* <div className="font-medium">Criteria {combo.criteriaIndex}</div> */}
                                                <div className="text-xs text-muted-foreground">
                                                    {combo.criteria.countryPositives?.length > 0 && (
                                                        <div>Include: {combo.criteria.countryPositives.slice(0, 2).join(", ")}
                                                            {combo.criteria.countryPositives.length > 2 && ` +${combo.criteria.countryPositives.length - 2}`}
                                                        </div>
                                                    )}
                                                    {combo.criteria.languagePositives?.length > 0 && (
                                                        <div>Lang: {combo.criteria.languagePositives.slice(0, 2).join(", ")}
                                                            {combo.criteria.languagePositives.length > 2 && ` +${combo.criteria.languagePositives.length - 2}`}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {/* <div className="font-medium">Config {combo.budgetIndex}</div> */}
                                                <div className="text-xs text-muted-foreground">
                                                    <div>Budget: {combo.budgetConfig.budget}</div>
                                                    <div>Bidding: {combo.budgetConfig.bidding}</div>
                                                    <div>Performance Goal : {combo.budgetConfig.performanceGoal}</div>
                                                    <div>Install Volume Tracking: {combo.budgetConfig.installVolumeTracking}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {/* <div className="text-sm"> */}
                                            {(campaignData.creative?.creativeList ?? []).map((creative: any) => {
                                                return (
                                                    <div key={creative.id} className="flex items-center gap-2 mb-2">
                                                        <Switch
                                                            checked={creative.enabled?.[combo.id] ?? true}
                                                            onCheckedChange={(checked) => {
                                                                // Create a new creative object with updated enabled state
                                                                const updatedCreative = {
                                                                    ...creative,
                                                                    enabled: { ...(creative.enabled ?? {}), [combo.id]: checked }
                                                                };

                                                                // Update the creative list with the new creative
                                                                const updatedCreativeList = campaignData.creative.creativeList.map((cr: any) =>
                                                                    cr.id === creative.id ? updatedCreative : cr
                                                                );

                                                                // Update campaign data
                                                                setCampaignData((prev: any) => ({
                                                                    ...prev,
                                                                    creative: {
                                                                        ...prev.creative,
                                                                        creativeList: updatedCreativeList
                                                                    }
                                                                }));

                                                                // Check if combo should be disabled when all creatives are disabled
                                                                updateComboEnabled(updatedCreativeList, combo);
                                                            }}
                                                        />
                                                        {creative.adGroupName}
                                                    </div>
                                                )
                                            })}
                                            {/* </div> */}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
            {/* Campaign Information */}
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">Campaign Name:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.name || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Game:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.game || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">App:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.app ? getAppNameById(campaignData.campaignInfo.app) : "Not set"}
                            </p>
                        </div>
                        <div>
                            <span className="font-medium">Start Date:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.startDate || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">End Date:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.endDateEnabled ? (campaignData.campaignInfo?.endDate || "Not set") : "Not set"}
                            </p>
                        </div>
                    </div>

                    {/* Campaign Criteria */}
                    {campaignData.campaignInfo?.criteria && campaignData.campaignInfo.criteria.length > 0 && (
                        <div>
                            <span className="font-medium">Campaign Criteria:</span>
                            <div className="mt-2 space-y-2">
                                {campaignData.campaignInfo.criteria.map((criteria: any, index: number) => (
                                    <div key={index} className="p-3 border rounded-lg bg-muted/50">
                                        <div className="text-sm font-medium mb-2">Criteria {index + 1}</div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                            <div>
                                                <span className="font-medium">Include Countries:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.countryPositives?.length > 0 ? criteria.countryPositives.join(", ") : "None"}
                                                </p>
                                            </div>
                                            <div>
                                                <span className="font-medium">Exclude Countries:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.countryNegatives?.length > 0 ? criteria.countryNegatives.join(", ") : "None"}
                                                </p>
                                            </div>
                                            <div>
                                                <span className="font-medium">Languages:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.languagePositives?.length > 0 ? criteria.languagePositives.join(", ") : "None"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Budget & Bidding */}
            <Card>
                <CardHeader>
                    <CardTitle>Budget & Bidding</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {campaignData.budgetBidding?.budgetBiddingList && campaignData.budgetBidding.budgetBiddingList.length > 0 ? (
                        <div className="space-y-3">
                            {campaignData.budgetBidding.budgetBiddingList.map((item: any, index: number) => (
                                <div key={item.id} className="p-3 border rounded-lg bg-muted/50">
                                    <div className="text-sm font-medium mb-2">Configuration {index + 1}</div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="font-medium">Budget:</span>
                                            <p className="text-muted-foreground">{item.budget || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Bidding:</span>
                                            <p className="text-muted-foreground">{item.bidding || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Performance Goal:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.performanceGoal, 'performanceGoal') || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Install Volume Tracking:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.installVolumeTracking, 'installVolumeTracking') || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">User Target:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.userTarget, 'userTarget') || "Not set"}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No budget & bidding configurations added</p>
                    )}
                </CardContent>
            </Card>

            {/* Ad Creative */}
            <Card>
                <CardHeader>
                    <CardTitle>Ad Creative</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {campaignData.creative?.creativeList && campaignData.creative.creativeList.length > 0 ? (
                        <div className="space-y-3">
                            {campaignData.creative.creativeList.map((item: any, index: number) => (
                                <div key={item.id} className="p-3 border rounded-lg bg-muted/50">
                                    <div className="text-xs font-semibold mb-1">Ad Group Name: {item.adGroupName}</div>

                                    {/* Headlines */}
                                    <div className="mb-3">
                                        <span className="font-medium text-xs">Headlines ({item.headlines?.length || 0}):</span>
                                        <div className="mt-1 space-y-1">
                                            {item.headlines?.map((headline: string, i: number) => (
                                                <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded">
                                                    {headline}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Descriptions */}
                                    <div className="mb-3">
                                        <span className="font-medium text-xs">Descriptions ({item.descriptions?.length || 0}):</span>
                                        <div className="mt-1 space-y-1">
                                            {item.descriptions?.map((desc: string, i: number) => (
                                                <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded">
                                                    {desc}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Images and Videos */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div>
                                            <span className="font-medium text-xs">Images ({item.images?.length || 0}):</span>
                                            <div className="mt-1 flex flex-wrap gap-1">
                                                {item.images?.length > 0 ? (
                                                    item.images.slice(0, 5).map((imageData: any, imgIndex: number) => {
                                                        // Handle both old and new format
                                                        const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                                                        const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                                                        return (
                                                            <TooltipProvider key={imgIndex}>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <div className="w-8 h-8 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                                                            {imageUrl ? (
                                                                                <img
                                                                                    src={imageUrl}
                                                                                    alt={`Image ${imgIndex + 1}`}
                                                                                    className="w-full h-full object-cover"
                                                                                    onError={(e) => {
                                                                                        e.currentTarget.style.display = 'none';
                                                                                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                                                    }}
                                                                                />
                                                                            ) : null}
                                                                            <div className={`w-full h-full flex items-center justify-center text-center text-[6px] text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                                                                <div>
                                                                                    <ImageIcon className="w-2 h-2" />
                                                                                    <span className="leading-none">
                                                                                        {resourceName && resourceName.length > 6 ? resourceName.substring(0, 6) + '...' : resourceName || 'No name'}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent side="top" className="max-w-xs bg-white">
                                                                        <div className="text-center">
                                                                            {/* <div className="font-medium mb-1">Image {imgIndex + 1}</div>
                                                                            <div className="text-xs text-muted-foreground break-all">
                                                                                {resourceName || 'No resource name'}
                                                                            </div> */}
                                                                            {imageUrl && (
                                                                                <div className="mt-2">
                                                                                    <img
                                                                                        src={imageUrl}
                                                                                        alt={`Preview ${imgIndex + 1}`}
                                                                                        className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                                                                    />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        );
                                                    })
                                                ) : (
                                                    <div className="text-xs text-muted-foreground">No images</div>
                                                )}
                                                {item.images?.length > 5 && (
                                                    <div className="w-8 h-8 bg-gray-200 rounded border flex items-center justify-center">
                                                        <span className="text-[6px] font-medium text-gray-600">
                                                            +{item.images.length - 5}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="font-medium text-xs">Videos ({item.videos?.length || 0}):</span>
                                            <div className="mt-1 space-y-1">
                                                {item.videos?.slice(0, 3).map((video: any, i: number) => {
                                                    // Handle both old and new format
                                                    const videoTitle = typeof video === 'string' ? video : video.youtube_video_title;
                                                    const videoId = typeof video === 'string' ? video : video.youtube_video_id;

                                                    return (
                                                        <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded truncate">
                                                            {videoTitle || videoId || 'Unknown video'}
                                                        </div>
                                                    );
                                                })}
                                                {item.videos?.length > 3 && (
                                                    <div className="text-xs text-muted-foreground">
                                                        +{item.videos.length - 3} more videos
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No creative configurations added</p>
                    )}
                </CardContent>
            </Card>

            <div className="text-center text-sm text-muted-foreground">
                Please review all information before completing the campaign creation.
            </div>
        </div>
    );
};

export const GGCampaignCreatorSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

// Main Campaign Creator Home Component
function MainComponent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));
    // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
        setParams(new URLSearchParams(searchParams));
    }, [searchParams]);

    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";

    const [campaignData, setCampaignData] = useState<any>({});
    const [currentStepData, setCurrentStepData] = useState<any>({});
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    // Store enable/disable state for each combination
    const [combinationStates, setCombinationStates] = useState<{ [key: string]: boolean }>({});

    const { createGGCampaign } = useApiGGCampaign();

    // Helper to generate all combinations
    const getCombinations = () => {
        const criteria = campaignData.campaignInfo?.criteria || [];
        const budgetConfigs = campaignData.budgetBidding?.budgetBiddingList || [];
        const creatives = campaignData.creative?.creativeList || [];
        const combinations = [];
        let rowId = 1;
        for (let c = 0; c < criteria.length; c++) {
            for (let b = 0; b < budgetConfigs.length; b++) {
                // for (let cr = 0; cr < creatives.length; cr++) {
                const id = rowId.toString();
                // Determine Device based on app type
                const device = /^\d+$/.test(campaignData.campaignInfo?.app) ? "IOS" : "AND";

                // Get AppNameID from app value
                const appNameID = getAppOptions().find(app => app.value === campaignData.campaignInfo?.app || "")?.id_app;

                // Get start date
                const startDate = campaignData.campaignInfo?.startDate || "";

                // Get custom name
                const customName = campaignData.campaignInfo?.name || "";

                // Check if there are any enabled creatives for this combination
                const hasEnabledCreatives = creatives.some((creative: any) =>
                    creative.enabled?.[id] !== false // Default to true if not explicitly set to false
                );

                combinations.push({
                    id,
                    fullCampaignName: `A|116||${device}|IN|${appNameID}||${startDate}|VN||${customName} #${combinations.length + 1}`,
                    criteriaIndex: c + 1,
                    budgetIndex: b + 1,
                    criteria: criteria[c],
                    budgetConfig: budgetConfigs[b],
                    creativeList: creatives,
                    enabled: combinationStates[id] !== undefined ? combinationStates[id] : hasEnabledCreatives,
                });
                rowId++;
                // }
            }
        }
        return combinations;
    };

    // Update combinationStates when campaignData changes (reset if needed)
    useEffect(() => {
        const combos = getCombinations();
        const newStates: { [key: string]: boolean } = {};
        combos.forEach((combo) => {
            // Check if there are any enabled creatives for this combination
            const hasEnabledCreatives = (campaignData.creative?.creativeList || []).some((creative: any) =>
                creative.enabled?.[combo.id] !== false // Default to true if not explicitly set to false
            );

            // Preserve existing state if it exists, otherwise use the creative-based logic
            newStates[combo.id] = combinationStates[combo.id] !== undefined ? combinationStates[combo.id] : hasEnabledCreatives;
        });
        setCombinationStates(newStates);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [campaignData.campaignInfo?.criteria, campaignData.budgetBidding?.budgetBiddingList, campaignData.creative?.creativeList]);

    const handleStepDataChange = (data: any) => {
        setCurrentStepData(data);
    };

    const handleStepChange = (currentStep: number, previousStep: number) => {
        // Save data from previous step
        if (previousStep >= 0) {
            const stepKeys = ["campaignInfo", "budgetBidding", "creative"];
            const key = stepKeys[previousStep];
            if (key) {
                setCampaignData((prev: any) => ({ ...prev, [key]: currentStepData }));
            }
        }

        // Load data for the new step
        const stepKeys = ["campaignInfo", "budgetBidding", "creative"];
        const key = stepKeys[currentStep];
        if (key && campaignData[key]) {
            setCurrentStepData(campaignData[key]);
        } else {
            setCurrentStepData({});
        }

        console.log(`Step changed from ${previousStep} to ${currentStep}`);
    };

    // Update combination enable/disable state
    const handleToggleCombination = (id: string, enabled: boolean) => {
        console.log("toggle", id, enabled);
        setCombinationStates((prev) => ({ ...prev, [id]: enabled }));
    };

    const handleComplete = async (completedSteps: StepConfig[]) => {
        // Save final step data
        const finalData = { ...campaignData, review: currentStepData };
        setCampaignData(finalData);

        // Generate all combinations and filter by enabled
        const allCombinations = getCombinations();
        const activeCombinations = allCombinations.filter((combo) => combo.enabled);

        // Convert activeCombinations to GoogleCampaignData[] format
        const googleCampaigns: GoogleCampaignData[] = activeCombinations.map((combo, index) => {
            const campaignInfo = finalData.campaignInfo;
            const budgetConfig = combo.budgetConfig;
            const creativeList = combo.creativeList || [];

            // Convert creatives to ad groups format
            const adGroups = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true).map((creative: any, creativeIndex: number) => ({
                id: "-1",
                adGroupName: creative.adGroupName || `Ad Group ${creativeIndex + 1}`,
                status: GoogleStatus.PAUSED,
                ad: {
                    id: "-1",
                    headlines: creative.headlines || [],
                    descriptions: creative.descriptions || [],
                    images: creative.images.map((image: any) => image.resource_name) || [],
                    youtubeVideos: creative.videos.map((video: any) => video.resource_name) || [],
                }
            }));

            return {
                id: `-${index + 1}`, // Temporary ID for new campaigns
                name: combo.fullCampaignName,
                status: GoogleStatus.PAUSED,
                campaignBudget: {
                    id: `-${index + 1}`,
                    name: combo.fullCampaignName,
                    amountMicros: `${(parseFloat(budgetConfig.budget) * 1000000).toString()}`,
                },
                appId: campaignInfo?.app || "",
                appStore: /^\d+$/.test(campaignInfo?.app) ? GoogleCampaignPlatform.APPLE : GoogleCampaignPlatform.GOOGLE,
                targetCpaMicros: `${(parseFloat(budgetConfig.bidding) * 1000000).toString()}`,
                criteria: {
                    locations: combo.criteria.countryPositives || [],
                    locationExcepts: combo.criteria.countryNegatives || [],
                    languages: combo.criteria.languagePositives || [],
                },
                adGroups: adGroups,
                startTime: campaignInfo?.startDate || "",
                endTime: campaignInfo?.endDateEnabled ? campaignInfo?.endDate : "",
            };
        });
        console.log("googleCampaigns", googleCampaigns);
        try {
            // Send to API
            const response = await createGGCampaign({
                "3655003729": googleCampaigns // Using the same ad account ID as in the example
            });

            console.log("API Response:", response);
            toast.success("Campaign created successfully!");

            // Log the data for debugging
            console.log("Campaign data:", finalData);
            console.log("Active combinations:", activeCombinations);
            console.log("Google Campaigns:", googleCampaigns);

            router.push(
                `/gg/queue/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
            );
        } catch (error) {
            console.error("Error creating campaigns:", error);
            toast.error("Failed to create campaigns. Please try again.");
        }
    };

    // Validation functions for each step
    const validateBasicInfo = () => {
        const errors: string[] = [];
        if (!currentStepData.name) {
            errors.push("Campaign name");
        }
        if (!currentStepData.criteria || currentStepData.criteria.length === 0) {
            errors.push("Criteria");
        }
        if (!currentStepData.game) {
            errors.push("Game");
        }
        if (!currentStepData.app) {
            errors.push("App");
        }
        if (!currentStepData.startDate) {
            errors.push("Start date");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const validateBudget = () => {
        const errors: string[] = [];
        if (!currentStepData.budgetBiddingList || currentStepData.budgetBiddingList.length === 0) {
            errors.push("Budget & Bidding");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const validateCreative = () => {
        const errors: string[] = [];
        if (!currentStepData.creativeList || currentStepData.creativeList.length === 0) {
            errors.push("Ad Creative");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const steps: StepConfig[] = [
        {
            id: "campaign-info",
            title: "Campaign Information",
            description: "Set up campaign details, countries, and basic settings",
            component: <CampaignInformation onDataChange={handleStepDataChange} initialData={campaignData.campaignInfo} validationErrors={validationErrors} />,
            validation: validateBasicInfo
        },
        {
            id: "budget-bidding",
            title: "Budget & Bidding",
            description: "Configure budget, performance goals, and bidding strategy",
            component: <BudgetAndBidding onDataChange={handleStepDataChange} initialData={campaignData.budgetBidding} validationErrors={validationErrors} />,
            validation: validateBudget
        },
        {
            id: "ad-creative",
            title: "Ad Creative",
            description: "Create your ad content and format",
            component: <AdCreative onDataChange={handleStepDataChange} initialData={campaignData.creative} validationErrors={validationErrors} />,
            validation: validateCreative
        },
        {
            id: "review-confirm",
            title: "Review & Confirm",
            description: "Review all information and create campaign",
            component: <ReviewAndConfirm campaignData={campaignData} combinations={getCombinations()} onToggleCombination={handleToggleCombination} combinationStates={combinationStates} setCampaignData={setCampaignData} />
        }
    ];

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold">Google Ads Campaign Creator</h1>
                <p className="text-muted-foreground mt-2">
                    Create and configure your Google Ads campaign step by step
                </p>
            </div>

            <Step
                steps={steps}
                onStepChange={handleStepChange}
                onComplete={handleComplete}
                showProgress={true}
                showStepNumbers={true}
                allowBackNavigation={true}
            />
        </div>
    );
}; 