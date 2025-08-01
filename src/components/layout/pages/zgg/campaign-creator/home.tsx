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
    const [formData, setFormData] = useState({
        budget: initialData?.budget || "",
        performanceGoal: initialData?.performanceGoal || "install",
        installVolumeTracking: initialData?.installVolumeTracking || "google_play",
        userTarget: initialData?.userTarget || "all_users",
        bidding: initialData?.bidding || ""
    });

    const handleChange = (field: string, value: any) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="budget" className={isFieldError("Budget") ? "text-destructive" : ""}>
                        Budget {isFieldError("Budget") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="budget"
                        type="number"
                        placeholder="Enter budget amount"
                        value={formData.budget}
                        onChange={(e) => handleChange("budget", e.target.value)}
                        className={isFieldError("Budget") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Budget") && (
                        <p className="text-sm text-destructive mt-1">Budget is required</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="bidding" className={isFieldError("Bidding") ? "text-destructive" : ""}>
                        Bidding {isFieldError("Bidding") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="bidding"
                        type="number"
                        placeholder="Enter bidding amount"
                        value={formData.bidding}
                        onChange={(e) => handleChange("bidding", e.target.value)}
                        className={isFieldError("Bidding") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Bidding") && (
                        <p className="text-sm text-destructive mt-1">Bidding is required</p>
                    )}
                </div>
            </div>

            <div>
                <Label htmlFor="performance-goal" className={isFieldError("Performance goal") ? "text-destructive" : ""}>
                    Performance Goal {isFieldError("Performance goal") && <span className="text-destructive">*</span>}
                </Label>
                <Select value={formData.performanceGoal} onValueChange={(value) => handleChange("performanceGoal", value)}>
                    <SelectTrigger className={isFieldError("Performance goal") ? "border-destructive focus-visible:ring-destructive" : ""}>
                        <SelectValue placeholder="Select performance goal" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="install">Install</SelectItem>
                        <SelectItem value="in_app_actions" disabled={true}>In-app actions</SelectItem>
                        <SelectItem value="in_app_action_value" disabled={true}>In-app action value</SelectItem>
                    </SelectContent>
                </Select>
                {isFieldError("Performance goal") && (
                    <p className="text-sm text-destructive mt-1">Performance goal is required</p>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="install-volume-tracking">Install Volume Tracking</Label>
                    <Select value={formData.installVolumeTracking} onValueChange={(value) => handleChange("installVolumeTracking", value)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select tracking method" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="google_play">Google Play</SelectItem>
                            <SelectItem value="firebase">Firebase</SelectItem>
                            <SelectItem value="appsflyer">Appsflyer</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <Label htmlFor="user-target" className={isFieldError("User target") ? "text-destructive" : ""}>
                        User Target {isFieldError("User target") && <span className="text-destructive">*</span>}
                    </Label>
                    <Select value={formData.userTarget} onValueChange={(value) => handleChange("userTarget", value)}>
                        <SelectTrigger className={isFieldError("User target") ? "border-destructive focus-visible:ring-destructive" : ""}>
                            <SelectValue placeholder="Select user target" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all_users">All Users</SelectItem>
                            <SelectItem value="inapp_actions" disabled={true}>User likely to perform an in-app action</SelectItem>
                        </SelectContent>
                    </Select>
                    {isFieldError("User target") && (
                        <p className="text-sm text-destructive mt-1">User target is required</p>
                    )}
                </div>
            </div>
        </div >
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
    const [formData, setFormData] = useState({
        headline: initialData?.headline || "",
        description: initialData?.description || "",
        adFormat: initialData?.adFormat || "image",
        imageUrl: initialData?.imageUrl || "",
        callToAction: initialData?.callToAction || "",
        videoUrl: initialData?.videoUrl || ""
    });

    const handleChange = (field: string, value: string) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div>
                <Label htmlFor="ad-format" className={isFieldError("Ad format") ? "text-destructive" : ""}>
                    Ad Format {isFieldError("Ad format") && <span className="text-destructive">*</span>}
                </Label>
                <Select value={formData.adFormat} onValueChange={(value) => handleChange("adFormat", value)}>
                    <SelectTrigger className={isFieldError("Ad format") ? "border-destructive focus-visible:ring-destructive" : ""}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="image">Image Ad</SelectItem>
                        <SelectItem value="video">Video Ad</SelectItem>
                        <SelectItem value="carousel">Carousel Ad</SelectItem>
                        <SelectItem value="story">Story Ad</SelectItem>
                    </SelectContent>
                </Select>
                {isFieldError("Ad format") && (
                    <p className="text-sm text-destructive mt-1">Ad format is required</p>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="headline" className={isFieldError("Headline") ? "text-destructive" : ""}>
                        Headline {isFieldError("Headline") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="headline"
                        placeholder="Enter ad headline"
                        value={formData.headline}
                        onChange={(e) => handleChange("headline", e.target.value)}
                        className={isFieldError("Headline") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Headline") && (
                        <p className="text-sm text-destructive mt-1">Headline is required</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="call-to-action">Call to Action</Label>
                    <Select value={formData.callToAction} onValueChange={(value) => handleChange("callToAction", value)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="learn_more">Learn More</SelectItem>
                            <SelectItem value="shop_now">Shop Now</SelectItem>
                            <SelectItem value="sign_up">Sign Up</SelectItem>
                            <SelectItem value="download">Download</SelectItem>
                            <SelectItem value="contact_us">Contact Us</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div>
                <Label htmlFor="description" className={isFieldError("Description") ? "text-destructive" : ""}>
                    Description {isFieldError("Description") && <span className="text-destructive">*</span>}
                </Label>
                <Textarea
                    id="description"
                    placeholder="Enter ad description"
                    value={formData.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                    className={isFieldError("Description") ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {isFieldError("Description") && (
                    <p className="text-sm text-destructive mt-1">Description is required</p>
                )}
            </div>

            {formData.adFormat === "image" && (
                <div>
                    <Label htmlFor="image-url" className={isFieldError("Image URL") ? "text-destructive" : ""}>
                        Image URL {isFieldError("Image URL") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="image-url"
                        placeholder="Enter image URL"
                        value={formData.imageUrl}
                        onChange={(e) => handleChange("imageUrl", e.target.value)}
                        className={isFieldError("Image URL") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Image URL") && (
                        <p className="text-sm text-destructive mt-1">Image URL is required for image ads</p>
                    )}
                </div>
            )}

            {formData.adFormat === "video" && (
                <div>
                    <Label htmlFor="video-url" className={isFieldError("Video URL") ? "text-destructive" : ""}>
                        Video URL {isFieldError("Video URL") && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                        id="video-url"
                        placeholder="Enter video URL"
                        value={formData.videoUrl}
                        onChange={(e) => handleChange("videoUrl", e.target.value)}
                        className={isFieldError("Video URL") ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {isFieldError("Video URL") && (
                        <p className="text-sm text-destructive mt-1">Video URL is required for video ads</p>
                    )}
                </div>
            )}
        </div>
    );
};

// Step 4: Review and Confirm
const ReviewAndConfirm: React.FC<{ campaignData: any }> = ({ campaignData }) => {
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">Campaign Name:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.name || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Countries:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.countries?.join(", ") || "Not set"}
                            </p>
                        </div>
                        <div>
                            <span className="font-medium">Budget:</span>
                            <p className="text-muted-foreground">-</p>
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
                            <span className="font-medium">Duration:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.startDate || "Not set"} - {campaignData.campaignInfo?.endDate || "Not set"}
                            </p>
                        </div>
                        <div>
                            <span className="font-medium">Performance Goal:</span>
                            <p className="text-muted-foreground">{campaignData.budgetBidding?.performanceGoal || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">User Target:</span>
                            <p className="text-muted-foreground">{campaignData.budgetBidding?.userTarget || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Bidding Strategy:</span>
                            <p className="text-muted-foreground">{campaignData.budgetBidding?.bidding || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Install Volume Tracking:</span>
                            <p className="text-muted-foreground">
                                {campaignData.budgetBidding?.installVolumeTracking ? "Enabled" : "Disabled"}
                            </p>
                        </div>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                        <Badge variant="default">
                            {campaignData.creative?.adFormat || "Image"} Ad
                        </Badge>
                        <Badge variant="outline">
                            {campaignData.campaignInfo?.countries?.length || 0} Countries
                        </Badge>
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
        if (!currentStepData.budget) {
            errors.push("Budget");
        }
        if (!currentStepData.performanceGoal || currentStepData.performanceGoal === "") {
            errors.push("Performance goal");
        }
        if (!currentStepData.userTarget || currentStepData.userTarget === "") {
            errors.push("User target");
        }
        if (!currentStepData.bidding) {
            errors.push("Bidding");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const validateCreative = () => {
        const errors: string[] = [];
        if (!currentStepData.headline) {
            errors.push("Headline");
        }
        if (!currentStepData.description) {
            errors.push("Description");
        }
        if (currentStepData.adFormat === "image" && !currentStepData.imageUrl) {
            errors.push("Image URL");
        }
        if (currentStepData.adFormat === "video" && !currentStepData.videoUrl) {
            errors.push("Video URL");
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