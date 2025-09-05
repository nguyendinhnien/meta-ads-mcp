"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { PlusIcon, TrashIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { DrawerBudgetBidding } from "./drawerBudgetBidding";
import { formatCurrencyUSD } from "@/lib/utils";

// Step 2: Budget & Bidding
export const BudgetAndBidding: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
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
                                    <TableCell>{formatCurrencyUSD(item.budget, true, "en-US", item.currencyCode)}</TableCell>
                                    <TableCell>{formatCurrencyUSD(item.bidding, true, "en-US", item.currencyCode)}</TableCell>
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
