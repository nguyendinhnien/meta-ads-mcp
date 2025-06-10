"use client";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircleIcon, XCircleIcon, AlertTriangleIcon, TrendingUpIcon, TrendingDownIcon, DollarSignIcon } from "lucide-react";
import { useCallback, useMemo } from "react";

interface ConfirmationDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    totalIncrease: number;
    totalDecrease: number;
    isLoading?: boolean;
    title?: string;
    description?: string;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
    open,
    onClose,
    onConfirm,
    totalIncrease,
    totalDecrease,
    isLoading = false,
    title = "Confirm Budget Changes",
    description = "Review the budget changes before proceeding with this action."
}) => {
    const hasChanges = useMemo(() => totalIncrease !== 0 || totalDecrease !== 0, [totalIncrease, totalDecrease]);
    const netChange = useMemo(() => totalIncrease + totalDecrease, [totalIncrease, totalDecrease]);
    const hasSignificantNetChange = useMemo(() => Math.abs(netChange) > 0.01, [netChange]);

    const formatCurrency = useCallback((amount: number): string => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(Math.abs(amount));
    }, []);

    const getNetChangeColor = useCallback((value: number): string => {
        if (value > 0) return 'text-green-600 dark:text-green-400';
        if (value < 0) return 'text-red-600 dark:text-red-400';
        return 'text-muted-foreground';
    }, []);

    const getNetChangeIcon = useCallback((value: number) => {
        if (value > 0) return <TrendingUpIcon className="h-4 w-4" />;
        if (value < 0) return <TrendingDownIcon className="h-4 w-4" />;
        return <DollarSignIcon className="h-4 w-4" />;
    }, []);

    const impactLevel = useMemo(() => {
        const absNetChange = Math.abs(netChange);
        if (absNetChange === 0) return 'neutral';
        if (absNetChange < 1000) return 'low';
        if (absNetChange < 10000) return 'medium';
        return 'high';
    }, [netChange]);

    const getImpactBadge = useCallback((level: string) => {
        switch (level) {
            case 'neutral':
                return <Badge variant="secondary" className="text-xs">Balanced</Badge>;
            case 'low':
                return <Badge variant="outline" className="text-xs">Low Impact</Badge>;
            case 'medium':
                return <Badge variant="default" className="text-xs">Medium Impact</Badge>;
            case 'high':
                return <Badge variant="destructive" className="text-xs">High Impact</Badge>;
            default:
                return null;
        }
    }, []);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent
                className="sm:max-w-[540px] p-0"
                aria-describedby="confirmation-description"
            >
                <DialogHeader className="p-6 pb-4 border-b">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                            <CheckCircleIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                            <DialogTitle className="text-xl font-semibold text-left">
                                {title}
                            </DialogTitle>
                            <DialogDescription id="confirmation-description" className="text-left mt-2">
                                {description}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="p-6 space-y-6">
                    {hasChanges ? (
                        <>
                            {/* Budget Summary Card */}
                            <Card className="border-2 border-muted">
                                <CardContent className="p-4">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-medium text-base">Budget Impact Summary</h4>
                                            {getImpactBadge(impactLevel)}
                                        </div>

                                        <div className="grid gap-3">
                                            {/* Budget Increase */}
                                            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                                                <div className="flex items-center gap-2">
                                                    <TrendingUpIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
                                                    <span className="font-medium text-green-800 dark:text-green-200">
                                                        Budget Increase
                                                    </span>
                                                </div>
                                                <span className="font-bold text-green-700 dark:text-green-300">
                                                    +{formatCurrency(totalIncrease)}
                                                </span>
                                            </div>

                                            {/* Budget Decrease */}
                                            <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                                                <div className="flex items-center gap-2">
                                                    <TrendingDownIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                                                    <span className="font-medium text-red-800 dark:text-red-200">
                                                        Budget Decrease
                                                    </span>
                                                </div>
                                                <span className="font-bold text-red-700 dark:text-red-300">
                                                    {formatCurrency(totalDecrease)}
                                                </span>
                                            </div>

                                            {/* Net Change */}
                                            <div className="border-t pt-3">
                                                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                                    <div className="flex items-center gap-2">
                                                        {getNetChangeIcon(netChange)}
                                                        <span className="font-semibold">Budget Change</span>
                                                    </div>
                                                    <span className={`font-bold text-lg ${getNetChangeColor(netChange)}`}>
                                                        {netChange > 0 ? '+' : ''}{formatCurrency(netChange)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Warning for significant net changes */}
                            {hasSignificantNetChange && (
                                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                                    <div className="flex items-start gap-3">
                                        <AlertTriangleIcon className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                                        <div className="space-y-1">
                                            <h5 className="font-medium text-yellow-800 dark:text-yellow-200">
                                                Budget Allocation Change Detected
                                            </h5>
                                            <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                                This action will {netChange > 0 ? 'increase' : 'decrease'} your total budget allocation by{' '}
                                                <span className="font-semibold">{formatCurrency(netChange)}</span>.
                                                Please ensure this aligns with your budget strategy.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Balanced budget confirmation */}
                            {!hasSignificantNetChange && netChange === 0 && (
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                                    <div className="flex items-start gap-3">
                                        <CheckCircleIcon className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                                        <div>
                                            <h5 className="font-medium text-green-800 dark:text-green-200">
                                                Balanced Budget Change
                                            </h5>
                                            <p className="text-sm text-green-700 dark:text-green-300">
                                                This action maintains your total budget allocation while redistributing funds.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="text-center py-8">
                            <div className="p-4 bg-muted/50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                                <XCircleIcon className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <h3 className="font-medium text-lg mb-2">No Budget Changes Detected</h3>
                            <p className="text-muted-foreground">
                                This action will not modify any budget allocations.
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-6 pt-0 flex-col sm:flex-row gap-3">
                    <div className="flex gap-3 w-full sm:w-auto sm:ml-auto">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isLoading}
                            className="flex-1 sm:flex-initial"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            onClick={onConfirm}
                            disabled={isLoading || !hasChanges}
                            className="flex-1 sm:flex-initial bg-primary hover:bg-primary/90"
                        >
                            {isLoading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <CheckCircleIcon className="w-4 h-4 mr-2" />
                                    Confirm Changes
                                </>
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ConfirmationDialog;
