"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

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
    const adAccount = useSearchParams().get("adAccountId");
    const { keys, setKeys } = useKeys();
    const googleAdAccounts = keys?.googleAdAccounts || [];
    const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccount);
    const currencyCode = googleAdAccount?.currency_code || "USD";

    const [formData, setFormData] = useState({
        budget: "",
        bidding: "",
        performanceGoal: "install",
        installVolumeTracking: "google_play",
        userTarget: "all_users",
        currencyCode: currencyCode,
    });
    const [errors, setErrors] = useState<string[]>([]);

    const formatNumberWithTwoDecimals = (value: string | number): string => {
        if (value === '' || value === null || value === undefined) {
            return '';
        }

        const stringValue = String(value);
        // Remove any non-numeric characters except decimal point
        let cleanedValue = stringValue.replace(/[^\d.]/g, '');

        // Handle multiple decimal points - keep only the first one
        const decimalIndex = cleanedValue.indexOf('.');
        if (decimalIndex !== -1) {
            const beforeDecimal = cleanedValue.substring(0, decimalIndex);
            const afterDecimal = cleanedValue.substring(decimalIndex + 1).replace(/\./g, '');
            // Limit to 2 decimal places
            if (afterDecimal.length > 2) {
                cleanedValue = beforeDecimal + '.' + afterDecimal.substring(0, 2);
            } else {
                cleanedValue = beforeDecimal + '.' + afterDecimal;
            }
        }

        // Handle empty string or just decimal point
        if (cleanedValue === '' || cleanedValue === '.') {
            return '';
        }

        // Parse to number to validate
        const numValue = parseFloat(cleanedValue);

        // Check if valid number
        if (isNaN(numValue) || !isFinite(numValue)) {
            return '';
        }

        // Return formatted string (keep as string for formData)
        return cleanedValue;
    };

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error when user starts typing
        if (errors.includes(field)) {
            setErrors(prev => prev.filter(e => e !== field));
        }
    };

    const handleChangeBudget = (e: React.ChangeEvent<HTMLInputElement>) => {
        const formattedValue = formatNumberWithTwoDecimals(e.target.value);
        handleChange("budget", formattedValue);
    };

    const handleChangeBidding = (e: React.ChangeEvent<HTMLInputElement>) => {
        const formattedValue = formatNumberWithTwoDecimals(e.target.value);
        handleChange("bidding", formattedValue);
    };

    const validateForm = () => {
        const newErrors: string[] = [];
        console.log(formData.budget, formData.bidding);
        if (!formData.budget || formData.budget === "" || Number(formData.budget) <= 0) newErrors.push("budget");
        if (!formData.bidding || formData.bidding === "" || Number(formData.bidding) <= 0) newErrors.push("bidding");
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
            userTarget: "all_users",
            currencyCode: currencyCode,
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
            userTarget: "all_users",
            currencyCode: currencyCode,
        });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Create Budget & Bidding</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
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

                    <div>
                        <Label htmlFor="budget" className={errors.includes("budget") ? "text-red-500" : ""}>
                            Budget {errors.includes("budget") && <span className="text-red-500">*</span>}
                        </Label>
                        <div className="relative">
                            <Input
                                id="budget"
                                type="number"
                                placeholder="Enter budget amount"
                                value={formData.budget}
                                onChange={handleChangeBudget}
                                className={`pr-12 ${errors.includes("budget") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                                step="0.01"
                                min="0"
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-sm text-muted-foreground">
                                {currencyCode}
                            </div>
                        </div>
                        {errors.includes("budget") && (
                            <p className="text-sm text-red-500 mt-1">
                                {Number(formData.budget) < 0 ? "Budget must be greater than 0" : "Budget is required"}
                            </p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="bidding" className={errors.includes("bidding") ? "text-red-500" : ""}>
                            Bidding {errors.includes("bidding") && <span className="text-red-500">*</span>}
                        </Label>
                        <div className="relative">
                            <Input
                                id="bidding"
                                type="number"
                                placeholder="Enter bidding amount"
                                value={formData.bidding}
                                onChange={handleChangeBidding}
                                className={`pr-12 ${errors.includes("bidding") ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                                step="0.01"
                                min="0"
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-sm text-muted-foreground">
                                {currencyCode}
                            </div>
                        </div>
                        {errors.includes("bidding") && (
                            <p className="text-sm text-red-500 mt-1">
                                {Number(formData.bidding) < 0 ? "Bidding must be greater than 0" : "Bidding is required"}
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleClose}>
                            Close
                        </Button>
                        <Button onClick={handleSubmit}>
                            Create Budget
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 