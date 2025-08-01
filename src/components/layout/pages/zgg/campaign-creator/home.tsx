"use client";

import React, { useState, Suspense } from "react";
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
import { Edit2Icon, PlusIcon, TrashIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";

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
                    Campaign Name {isFieldError("Campaign name") && <span className="text-destructive">*</span>}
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
                        Campaign Criteria {isFieldError("Criteria") && <span className="text-destructive">*</span>}
                    </Label>
                    <Button variant="outline" onClick={handleOpenDrawerNew}>
                        <PlusIcon className="w-4 h-4" /> New Criteria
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
                                <TableHead>Criteria ID</TableHead>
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
                                        <TableCell>{c.countryPositives.join(", ") || '-'}</TableCell>
                                        <TableCell>{c.countryNegatives.join(", ") || '-'}</TableCell>
                                        <TableCell>{c.languagePositives.join(", ") || '-'}</TableCell>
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
                    <Label htmlFor="game" className={isFieldError("Game") ? "text-destructive" : ""}>
                        Game {isFieldError("Game") && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={formData.game} onValueChange={(value) => handleChange("game", value)}>
                        <SelectTrigger className={isFieldError("Game") ? "border-destructive focus-visible:ring-destructive" : ""}>
                            <SelectValue placeholder="Select game" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="game-1">Puzzle Master</SelectItem>
                            <SelectItem value="game-2">Racing Legends</SelectItem>
                            <SelectItem value="game-3">Strategy Empire</SelectItem>
                            <SelectItem value="game-4">Adventure Quest</SelectItem>
                            <SelectItem value="game-5">Sports Champion</SelectItem>
                        </SelectContent>
                    </Select>
                    {isFieldError("Game") && (
                        <p className="text-sm text-destructive mt-1">Game selection is required</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="app" className={isFieldError("App") ? "text-destructive" : ""}>
                        App {isFieldError("App") && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={formData.app} onValueChange={(value) => handleChange("app", value)}>
                        <SelectTrigger className={isFieldError("App") ? "border-destructive focus-visible:ring-destructive" : ""}>
                            <SelectValue placeholder="Select app" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="app-1">MyApp Pro</SelectItem>
                            <SelectItem value="app-2">GameCenter</SelectItem>
                            <SelectItem value="app-3">SocialConnect</SelectItem>
                            <SelectItem value="app-4">BusinessSuite</SelectItem>
                            <SelectItem value="app-5">EntertainmentHub</SelectItem>
                        </SelectContent>
                    </Select>
                    {isFieldError("App") && (
                        <p className="text-sm text-destructive mt-1">App selection is required</p>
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

                <div>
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
                </div>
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

// Step 3: Target Audience
const TargetAudience: React.FC<{ onDataChange: (data: any) => void }> = ({ onDataChange }) => {
    const [formData, setFormData] = useState({
        ageRange: "",
        gender: "",
        interests: "",
        location: "",
        language: "en",
        customAudience: ""
    });

    const handleChange = (field: string, value: string) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="age-range">Age Range</Label>
                    <Select value={formData.ageRange} onValueChange={(value) => handleChange("ageRange", value)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select age range" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="18-24">18-24</SelectItem>
                            <SelectItem value="25-34">25-34</SelectItem>
                            <SelectItem value="35-44">35-44</SelectItem>
                            <SelectItem value="45-54">45-54</SelectItem>
                            <SelectItem value="55+">55+</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={formData.gender} onValueChange={(value) => handleChange("gender", value)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                        id="location"
                        placeholder="Enter target location"
                        value={formData.location}
                        onChange={(e) => handleChange("location", e.target.value)}
                    />
                </div>

                <div>
                    <Label htmlFor="language">Language</Label>
                    <Select value={formData.language} onValueChange={(value) => handleChange("language", value)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="es">Spanish</SelectItem>
                            <SelectItem value="fr">French</SelectItem>
                            <SelectItem value="de">German</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div>
                <Label htmlFor="interests">Interests</Label>
                <Input
                    id="interests"
                    placeholder="Enter target interests (comma separated)"
                    value={formData.interests}
                    onChange={(e) => handleChange("interests", e.target.value)}
                />
            </div>

            <div>
                <Label htmlFor="custom-audience">Custom Audience (Optional)</Label>
                <Input
                    id="custom-audience"
                    placeholder="Enter custom audience name"
                    value={formData.customAudience}
                    onChange={(e) => handleChange("customAudience", e.target.value)}
                />
            </div>
        </div>
    );
};

// Step 4: Ad Creative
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
                                <TableCell colSpan={6} className="text-center">No creative configurations added</TableCell>
                            </TableRow>
                        ) : (
                            creativeList.map((item, index) => (
                                <TableRow key={item.id}>
                                    <TableCell>{index + 1}</TableCell>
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
                                        <div className="text-sm">
                                            {item.images?.length || 0} images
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
const ReviewAndConfirm: React.FC<{ campaignData: any }> = ({ campaignData }) => {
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

    return (
        <div className="space-y-6">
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
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.app || "Not set"}</p>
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
                                    <div className="text-sm font-medium mb-2">Creative {index + 1}</div>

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
                                            <div className="mt-1 space-y-1">
                                                {item.images?.slice(0, 3).map((image: string, i: number) => (
                                                    <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded truncate">
                                                        {image}
                                                    </div>
                                                ))}
                                                {item.images?.length > 3 && (
                                                    <div className="text-xs text-muted-foreground">
                                                        +{item.images.length - 3} more images
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="font-medium text-xs">Videos ({item.videos?.length || 0}):</span>
                                            <div className="mt-1 space-y-1">
                                                {item.videos?.slice(0, 3).map((video: string, i: number) => (
                                                    <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded truncate">
                                                        {video}
                                                    </div>
                                                ))}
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

            {/* Summary Stats */}
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <Badge variant="default">
                            {campaignData.campaignInfo?.criteria?.length || 0} Criteria
                        </Badge>
                        <Badge variant="outline">
                            {campaignData.budgetBidding?.budgetBiddingList?.length || 0} Budget Configs
                        </Badge>
                        <Badge variant="secondary">
                            {campaignData.creative?.creativeList?.length || 0} Creatives
                        </Badge>
                        <Badge variant="outline">
                            {campaignData.campaignInfo?.game || "No"} Game
                        </Badge>
                        <Badge variant="outline">
                            {campaignData.campaignInfo?.app || "No"} App
                        </Badge>
                    </div>

                    {/* Campaign Combinations Table */}
                    <div className="mt-6">
                        <h4 className="text-sm font-medium mb-3">Campaign Combinations</h4>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Enable</TableHead>
                                    <TableHead>Campaign</TableHead>
                                    <TableHead>Criteria</TableHead>
                                    <TableHead>Budget Config</TableHead>
                                    <TableHead>Creative</TableHead>
                                    <TableHead>Description</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(() => {
                                    const criteria = campaignData.campaignInfo?.criteria || [];
                                    const budgetConfigs = campaignData.budgetBidding?.budgetBiddingList || [];
                                    const creatives = campaignData.creative?.creativeList || [];

                                    if (criteria.length === 0 || budgetConfigs.length === 0 || creatives.length === 0) {
                                        return (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center text-muted-foreground">
                                                    No combinations available. Please add criteria, budget configurations, and creatives.
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }

                                    const campaignName = campaignData.campaignInfo?.name || "Campaign";

                                    const combinations = [];
                                    let rowId = 1;

                                    for (let c = 0; c < criteria.length; c++) {
                                        for (let b = 0; b < budgetConfigs.length; b++) {
                                            for (let cr = 0; cr < creatives.length; cr++) {
                                                combinations.push({
                                                    id: rowId++,
                                                    criteriaIndex: c + 1,
                                                    budgetIndex: b + 1,
                                                    creativeIndex: cr + 1,
                                                    criteria: criteria[c],
                                                    budgetConfig: budgetConfigs[b],
                                                    creative: creatives[cr],
                                                    enabled: true // default enabled
                                                });
                                            }
                                        }
                                    }

                                    return combinations.map((combo) => (
                                        <TableRow key={combo.id}>
                                            <TableCell>
                                                <Switch
                                                    defaultChecked={combo.enabled}
                                                    onCheckedChange={(checked) => {
                                                        combo.enabled = checked;
                                                        // You can add logic here to handle the enable/disable state
                                                        console.log(`Combination ${combo.id} ${checked ? 'enabled' : 'disabled'}`);
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {campaignName} #{combo.id}
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    <div className="font-medium">Criteria {combo.criteriaIndex}</div>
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
                                                    <div className="font-medium">Config {combo.budgetIndex}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        <div>Budget: {combo.budgetConfig.budget}</div>
                                                        <div>Bidding: {combo.budgetConfig.bidding}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    <div className="font-medium">Creative {combo.creativeIndex}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        <div>{combo.creative.headlines?.length || 0} headlines</div>
                                                        <div>{combo.creative.descriptions?.length || 0} descriptions</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-xs text-muted-foreground max-w-xs">
                                                    Campaign targeting {combo.criteria.countryPositives?.length || 0} countries with budget ${combo.budgetConfig.budget} and {combo.creative.headlines?.length || 0} headlines
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ));
                                })()}
                            </TableBody>
                        </Table>
                    </div>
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
    const [campaignData, setCampaignData] = useState<any>({});
    const [currentStepData, setCurrentStepData] = useState<any>({});
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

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

    const handleComplete = (completedSteps: StepConfig[]) => {
        // Save final step data
        const finalData = { ...campaignData, review: currentStepData };
        setCampaignData(finalData);

        toast.success("Campaign created successfully!");
        console.log("Campaign data:", finalData);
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
            component: <ReviewAndConfirm campaignData={campaignData} />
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
            {/* <Tabs defaultValue="step-by-step" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="step-by-step">Step by Step</TabsTrigger>
                    <TabsTrigger value="quick-create">Quick Create</TabsTrigger>
                </TabsList>

                <TabsContent value="step-by-step" className="mt-6">
                    <Step
                        steps={steps}
                        onStepChange={handleStepChange}
                        onComplete={handleComplete}
                        showProgress={true}
                        showStepNumbers={true}
                        allowBackNavigation={true}
                    />
                </TabsContent>

                <TabsContent value="quick-create" className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Quick Campaign Creation</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">
                                Quick create feature coming soon. For now, please use the step-by-step process above.
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs> */}
        </div>
    );
}; 