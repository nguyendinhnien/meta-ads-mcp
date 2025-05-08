"use client";
import { GameMetrics } from "@/lib/types-rule";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { toast } from "sonner";
import { useState } from "react";

interface GameMetricsFormProps {
    value: GameMetrics;
    onChange: (value: GameMetrics) => void;
    onClose: (value: boolean) => void;
}

export const GameMetricsForm = ({ value, onChange, onClose }: GameMetricsFormProps) => {
    const { fakeGameMetrics } = useApiRule();
    const [isSaving, setIsSaving] = useState(false);

    const handleChangeNumber = (field: keyof GameMetrics, newValue: string) => {
        // Allow empty string, numbers, single decimal point, and minus sign at start
        if (newValue === '' || newValue === '-' || newValue === '.') {
            onChange({
                ...value,
                [field]: newValue
            });
            return;
        }

        // Check if the input is a valid number format
        const isValidNumber = /^-?\d*\.?\d*$/.test(newValue);
        if (!isValidNumber) return;

        onChange({
            ...value,
            [field]: newValue
        });
    };

    const handleChange = (field: keyof GameMetrics, newValue: string) => {
        if (field === 'report_date') {
            // Ensure the date is in the correct format
            const date = new Date(newValue);
            if (!isNaN(date.getTime())) {
                const formattedDate = date.toISOString().split('T')[0];
                onChange({
                    ...value,
                    [field]: formattedDate
                });
            }
        } else {
            onChange({
                ...value,
                [field]: newValue
            });
        }
    };

    const handleSave = async () => {
        if (isSaving) return; // Prevent multiple saves
        setIsSaving(true);
        let isReload = false;
        try {
            await fakeGameMetrics(value);
            toast.success("Game metrics saved successfully");
            isReload = true;
        } catch (error) {
            console.error('Failed to save game metrics:', error);
            toast.error("Failed to save game metrics");
        } finally {
            setIsSaving(false);
            onClose(isReload);
        }
    };

    return (
        <div className="space-y-4">

            {/* Basic Information */}
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="report_date">Report Date</Label>
                    <Input
                        id="report_date"
                        type="date"
                        value={value.report_date ? new Date(value.report_date).toISOString().split('T')[0] : ""}
                        onChange={(e) => handleChange('report_date', e.target.value)}
                        placeholder="Metrics Date"
                        max={new Date().toISOString().split('T')[0]}
                        className="w-full"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="app_name">App Name</Label>
                    <Input
                        disabled={true}
                        id="app_name"
                        type="text"
                        value={value.app_name}
                        onChange={(e) => handleChange('app_name', e.target.value)}
                        className="w-full"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="platform">Platform</Label>
                    <Input
                        id="platform"
                        type="text"
                        value={value.platform}
                        onChange={(e) => handleChange('platform', e.target.value)}
                        className="w-full"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="ip2_country_code">Country Code</Label>
                    <Input
                        id="ip2_country_code"
                        type="text"
                        value={value.ip2_country_code}
                        onChange={(e) => handleChange('ip2_country_code', e.target.value)}
                        className="w-full"
                    />
                </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
                {/* Revenue Metrics */}
                <div className="space-y-2">
                    <Label>Revenue (Rev)</Label>
                    {[0, 1, 3, 7, 15, 30].map(days => (
                        <div key={`rev${days}`} className="space-y-1">
                            <Label htmlFor={`rev${days}`} className="text-xs">Rev{days}</Label>
                            <Input
                                id={`rev${days}`}
                                type="text"
                                value={value[`Rev${days}` as keyof GameMetrics]?.toString() || ''}
                                onChange={(e) => handleChangeNumber(`Rev${days}` as keyof GameMetrics, e.target.value)}
                                className="w-full text-right"
                            />
                        </div>
                    ))}
                </div>

                {/* ROAS Metrics */}
                <div className="space-y-2">
                    <Label>ROAS</Label>
                    {[0, 1, 3, 7, 15, 30].map(days => (
                        <div key={`roas${days}`} className="space-y-1">
                            <Label htmlFor={`roas${days}`} className="text-xs">ROAS{days}</Label>
                            <Input
                                id={`roas${days}`}
                                type="text"
                                value={value[`ROAS${days}` as keyof GameMetrics]?.toString() || ''}
                                onChange={(e) => handleChangeNumber(`ROAS${days}` as keyof GameMetrics, e.target.value)}
                                className="w-full text-right"
                            />
                        </div>
                    ))}
                </div>

                {/* CV Metrics */}
                <div className="space-y-2">
                    <Label>CV</Label>
                    {[0, 1, 3, 7, 15, 30].map(days => (
                        <div key={`cv${days}`} className="space-y-1">
                            <Label htmlFor={`cv${days}`} className="text-xs">CV{days}</Label>
                            <Input
                                id={`cv${days}`}
                                type="text"
                                value={value[`CV${days}` as keyof GameMetrics]?.toString() || ''}
                                onChange={(e) => handleChangeNumber(`CV${days}` as keyof GameMetrics, e.target.value)}
                                className="w-full text-right"
                            />
                        </div>
                    ))}
                </div>

                {/* RR Metrics */}
                <div className="space-y-2">
                    <Label>RR</Label>
                    {[1, 3, 7, 15, 30].map(days => (
                        <div key={`rr${days}`} className="space-y-1">
                            <Label htmlFor={`rr${days}`} className="text-xs">RR{days}</Label>
                            <Input
                                id={`rr${days}`}
                                type="text"
                                value={value[`RR${days}` as keyof GameMetrics]?.toString() || ''}
                                onChange={(e) => handleChangeNumber(`RR${days}` as keyof GameMetrics, e.target.value)}
                                className="w-full text-right"
                            />
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex justify-between items-center">
                <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="min-w-[120px]"
                >
                    {isSaving ? (
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            <span>Saving...</span>
                        </div>
                    ) : (
                        "Save Changes"
                    )}
                </Button>
            </div>
        </div>
    );
}; 