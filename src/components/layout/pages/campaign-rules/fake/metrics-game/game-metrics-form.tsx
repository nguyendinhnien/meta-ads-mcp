"use client";
import { GameMetrics } from "@/lib/types-rule";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { toast } from "sonner";

interface GameMetricsFormProps {
    value: GameMetrics;
    onChange: (value: GameMetrics) => void;
    onClose: (value: boolean) => void;
}

export const GameMetricsForm = ({ value, onChange, onClose }: GameMetricsFormProps) => {
    const { fakeGameMetrics } = useApiRule();

    const formatNumber = (num: number | null): string => {
        if (num === null) return "Null";
        if (num === 0) return "0";
        if (num < 0.01) return num.toExponential(2);
        return num.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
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
            // Remove any non-numeric characters except decimal point
            const cleanValue = newValue.replace(/[^0-9.-]/g, '');
            const numericValue = cleanValue === '' ? 0 : parseFloat(cleanValue) || 0;
            onChange({
                ...value,
                [field]: numericValue
            });
        }
    };

    const handleSave = async () => {
        let isReload = false;
        try {
            await fakeGameMetrics(value);
            toast.success("Game metrics saved successfully");
            isReload = true;
        } catch (error) {
            console.error('Failed to save game metrics:', error);
            toast.error("Failed to save game metrics");
        } finally {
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
                                inputMode="decimal"
                                value={formatNumber(Number(value[`Rev${days}` as keyof GameMetrics] || 0))}
                                onChange={(e) => handleChange(`Rev${days}` as keyof GameMetrics, e.target.value)}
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
                                inputMode="decimal"
                                value={formatNumber(Number(value[`ROAS${days}` as keyof GameMetrics] || 0))}
                                onChange={(e) => handleChange(`ROAS${days}` as keyof GameMetrics, e.target.value)}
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
                                inputMode="decimal"
                                value={formatNumber(Number(value[`CV${days}` as keyof GameMetrics] || 0))}
                                onChange={(e) => handleChange(`CV${days}` as keyof GameMetrics, e.target.value)}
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
                                inputMode="decimal"
                                value={formatNumber(Number(value[`RR${days}` as keyof GameMetrics] || 0))}
                                onChange={(e) => handleChange(`RR${days}` as keyof GameMetrics, e.target.value)}
                                className="w-full text-right"
                            />
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex justify-between items-center">
                <Button onClick={handleSave}>
                    Save Changes
                </Button>
            </div>
        </div>
    );
}; 