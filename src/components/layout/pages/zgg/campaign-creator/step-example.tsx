"use client";

import React, { useState } from "react";
import { Step, StepConfig } from "./step";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// Step 1: Campaign Basic Information
const CampaignBasicInfo: React.FC<{ onDataChange: (data: any) => void }> = ({ onDataChange }) => {
    const [formData, setFormData] = useState({
        name: "",
        objective: "",
        description: ""
    });

    const handleChange = (field: string, value: string) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    return (
        <div className="space-y-4">
            <div>
                <Label htmlFor="campaign-name">Campaign Name</Label>
                <Input
                    id="campaign-name"
                    placeholder="Enter campaign name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                />
            </div>

            <div>
                <Label htmlFor="campaign-objective">Campaign Objective</Label>
                <Select value={formData.objective} onValueChange={(value) => handleChange("objective", value)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select campaign objective" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="awareness">Brand Awareness</SelectItem>
                        <SelectItem value="traffic">Traffic</SelectItem>
                        <SelectItem value="conversions">Conversions</SelectItem>
                        <SelectItem value="sales">Sales</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div>
                <Label htmlFor="campaign-description">Description</Label>
                <Textarea
                    id="campaign-description"
                    placeholder="Enter campaign description"
                    value={formData.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                />
            </div>
        </div>
    );
};

// Step 2: Budget and Schedule
const BudgetAndSchedule: React.FC<{ onDataChange: (data: any) => void }> = ({ onDataChange }) => {
    const [formData, setFormData] = useState({
        budget: "",
        budgetType: "daily",
        startDate: "",
        endDate: "",
        isActive: true
    });

    const handleChange = (field: string, value: any) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="budget">Budget</Label>
                    <Input
                        id="budget"
                        type="number"
                        placeholder="Enter budget amount"
                        value={formData.budget}
                        onChange={(e) => handleChange("budget", e.target.value)}
                    />
                </div>

                <div>
                    <Label htmlFor="budget-type">Budget Type</Label>
                    <Select value={formData.budgetType} onValueChange={(value) => handleChange("budgetType", value)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="lifetime">Lifetime</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="start-date">Start Date</Label>
                    <Input
                        id="start-date"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => handleChange("startDate", e.target.value)}
                    />
                </div>

                <div>
                    <Label htmlFor="end-date">End Date</Label>
                    <Input
                        id="end-date"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => handleChange("endDate", e.target.value)}
                    />
                </div>
            </div>

            <div className="flex items-center space-x-2">
                <Switch
                    id="is-active"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => handleChange("isActive", checked)}
                />
                <Label htmlFor="is-active">Campaign is active</Label>
            </div>
        </div>
    );
};

// Step 3: Target Audience
const TargetAudience: React.FC<{ onDataChange: (data: any) => void }> = ({ onDataChange }) => {
    const [formData, setFormData] = useState({
        ageRange: "",
        gender: "",
        interests: "",
        location: ""
    });

    const handleChange = (field: string, value: string) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        onDataChange(newData);
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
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

            <div>
                <Label htmlFor="interests">Interests</Label>
                <Input
                    id="interests"
                    placeholder="Enter target interests"
                    value={formData.interests}
                    onChange={(e) => handleChange("interests", e.target.value)}
                />
            </div>

            <div>
                <Label htmlFor="location">Location</Label>
                <Input
                    id="location"
                    placeholder="Enter target location"
                    value={formData.location}
                    onChange={(e) => handleChange("location", e.target.value)}
                />
            </div>
        </div>
    );
};

// Step 4: Review and Confirm
const ReviewAndConfirm: React.FC<{ campaignData: any }> = ({ campaignData }) => {
    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">Campaign Name:</span>
                            <p className="text-muted-foreground">{campaignData.basicInfo?.name || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Objective:</span>
                            <p className="text-muted-foreground">{campaignData.basicInfo?.objective || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Budget:</span>
                            <p className="text-muted-foreground">
                                ${campaignData.budget?.budget || "0"} ({campaignData.budget?.budgetType || "daily"})
                            </p>
                        </div>
                        <div>
                            <span className="font-medium">Duration:</span>
                            <p className="text-muted-foreground">
                                {campaignData.budget?.startDate || "Not set"} - {campaignData.budget?.endDate || "Not set"}
                            </p>
                        </div>
                    </div>

                    <div className="pt-2">
                        <Badge variant={campaignData.budget?.isActive ? "default" : "secondary"}>
                            {campaignData.budget?.isActive ? "Active" : "Inactive"}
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

// Main Campaign Creator Step Example
export const CampaignCreatorStepExample: React.FC = () => {
    const [campaignData, setCampaignData] = useState<any>({});
    const [currentStepData, setCurrentStepData] = useState<any>({});

    const handleStepDataChange = (data: any) => {
        setCurrentStepData(data);
    };

    const handleStepChange = (currentStep: number, previousStep: number) => {
        // Save data from previous step
        if (previousStep >= 0) {
            const stepKeys = ["basicInfo", "budget", "audience"];
            const key = stepKeys[previousStep];
            if (key) {
                setCampaignData((prev: any) => ({ ...prev, [key]: currentStepData }));
            }
        }

        // Reset current step data
        setCurrentStepData({});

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
        return currentStepData.name && currentStepData.objective;
    };

    const validateBudget = () => {
        return currentStepData.budget && currentStepData.startDate && currentStepData.endDate;
    };

    const validateAudience = () => {
        return currentStepData.ageRange && currentStepData.location;
    };

    const steps: StepConfig[] = [
        {
            id: "basic-info",
            title: "Campaign Information",
            description: "Set up basic campaign details and objectives",
            component: <CampaignBasicInfo onDataChange={handleStepDataChange} />,
            validation: validateBasicInfo
        },
        {
            id: "budget-schedule",
            title: "Budget & Schedule",
            description: "Configure budget and campaign timeline",
            component: <BudgetAndSchedule onDataChange={handleStepDataChange} />,
            validation: validateBudget
        },
        {
            id: "target-audience",
            title: "Target Audience",
            description: "Define your target audience demographics",
            component: <TargetAudience onDataChange={handleStepDataChange} />,
            validation: validateAudience
        },
        {
            id: "review-confirm",
            title: "Review & Confirm",
            description: "Review all information and create campaign",
            component: <ReviewAndConfirm campaignData={campaignData} />
        }
    ];

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Campaign Creator</h1>
                <p className="text-muted-foreground">
                    Follow the steps below to create your campaign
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