"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";

interface BudgetBiddingData {
    id: string;
    budget: string;
    bidding: string;
    performanceGoal: string;
    installVolumeTracking: string;
    userTarget: string;
}

interface DrawerBudgetBiddingProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (data: BudgetBiddingData) => void;
}

export const DrawerBudgetBidding: React.FC<DrawerBudgetBiddingProps> = ({
    open,
    onOpenChange,
    onSubmit
}) => {
    const [formData, setFormData] = useState({
        budget: "",
        bidding: "",
        performanceGoal: "install",
        installVolumeTracking: "google_play",
        userTarget: "all_users"
    });
    const [errors, setErrors] = useState<string[]>([]);

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error when user starts typing
        if (errors.includes(field)) {
            setErrors(prev => prev.filter(e => e !== field));
        }
    };

    const validateForm = () => {
        const newErrors: string[] = [];
        if (!formData.budget) newErrors.push("budget");
        if (!formData.bidding) newErrors.push("bidding");
        setErrors(newErrors);
        return newErrors.length === 0;
    };

    const handleSubmit = () => {
        if (!validateForm()) {
            return;
        }

        const newData: BudgetBiddingData = {
            id: Date.now().toString(),
            ...formData
        };
        onSubmit(newData);

        // Reset form
        setFormData({
            budget: "",
            bidding: "",
            performanceGoal: "install",
            installVolumeTracking: "google_play",
            userTarget: "all_users"
        });
        setErrors([]);

        onOpenChange(false);
    };

    const handleClose = () => {
        // Reset form
        setFormData({
            budget: "",
            bidding: "",
            performanceGoal: "install",
            installVolumeTracking: "google_play",
            userTarget: "all_users"
        });
        onOpenChange(false);
    };

    return (
        <Drawer open={open} onOpenChange={onOpenChange} direction="right">
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>Create Budget & Bidding</DrawerTitle>
                </DrawerHeader>

                <div className="p-6 space-y-6">
                    <div>
                        <Label htmlFor="budget" className={errors.includes("budget") ? "text-destructive" : ""}>
                            Budget {errors.includes("budget") && <span className="text-destructive">*</span>}
                        </Label>
                        <Input
                            id="budget"
                            type="number"
                            placeholder="Enter budget amount"
                            value={formData.budget}
                            onChange={(e) => handleChange("budget", e.target.value)}
                            className={errors.includes("budget") ? "border-destructive focus-visible:ring-destructive" : ""}
                        />
                        {errors.includes("budget") && (
                            <p className="text-sm text-destructive mt-1">Budget is required</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="bidding" className={errors.includes("bidding") ? "text-destructive" : ""}>
                            Bidding {errors.includes("bidding") && <span className="text-destructive">*</span>}
                        </Label>
                        <Input
                            id="bidding"
                            type="number"
                            placeholder="Enter bidding amount"
                            value={formData.bidding}
                            onChange={(e) => handleChange("bidding", e.target.value)}
                            className={errors.includes("bidding") ? "border-destructive focus-visible:ring-destructive" : ""}
                        />
                        {errors.includes("bidding") && (
                            <p className="text-sm text-destructive mt-1">Bidding is required</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="performance-goal">Performance Goal</Label>
                        <Select value={formData.performanceGoal} onValueChange={(value) => handleChange("performanceGoal", value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select performance goal" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="install">Install</SelectItem>
                                <SelectItem value="in_app_actions" disabled={true}>In-app actions</SelectItem>
                                <SelectItem value="in_app_action_value" disabled={true}>In-app action value</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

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
                        <Label htmlFor="user-target">User Target</Label>
                        <Select value={formData.userTarget} onValueChange={(value) => handleChange("userTarget", value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select user target" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all_users">All Users</SelectItem>
                                <SelectItem value="inapp_actions" disabled={true}>User likely to perform an in-app action</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DrawerFooter>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleClose}>
                            Close
                        </Button>
                        <Button onClick={handleSubmit}>
                            Create Budget
                        </Button>
                    </div>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}; 