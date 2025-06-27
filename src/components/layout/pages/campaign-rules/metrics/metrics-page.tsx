"use client";

import { CountrySelector } from "@/components/custom/country-selector";
import { GameSelector } from "@/components/custom/game-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { AggregatedMetricsResponse } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { useState } from "react";
import { toast } from "sonner";

const TIMEFRAMES = [
    { value: null, label: "All Timeframes" },
    { value: 0, label: "Report Day" },
    { value: 1, label: "1 Day" },
    { value: 3, label: "3 Days" },
    { value: 7, label: "7 Days" },
    { value: 15, label: "15 Days" },
    { value: 30, label: "30 Days" },
    { value: 60, label: "60 Days" }
];

const TARGET_TYPES = [
    { value: "campaign", label: "Campaign" },
    { value: "adset", label: "Ad Set" },
    { value: "ad", label: "Ad" },
];

const METRIC_TYPES = [
    { value: "regular", label: "Regular Metrics" },
    { value: "game", label: "Game Metrics" }
];

export default function MetricsPageComponent() {
    const { keys } = useKeys();
    const games = keys.games;
    const countries = keys.countries;
    const workspace = keys.workspace;
    const filteredCountries =
        Array.isArray(countries) &&
            Array.isArray(workspace?.manageCountries)
            ? countries.filter(
                (country: any) =>
                    workspace.manageCountries.includes(country.code)
            ).sort((a: any, b: any) => a.code.localeCompare(b.code))
            : [];

    const { getAggregatedMetrics, getAggregatedGameMetrics } = useApiRule();
    const [metricType, setMetricType] = useState("regular");
    const [targetId, setTargetId] = useState("");
    const [targetType, setTargetType] = useState(TARGET_TYPES[0].value);
    const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
    const [timeframe, setTimeframe] = useState<number | null>(7);

    // Game metrics specific fields
    const [gameIdSelected, setGameIdSelected] = useState<string>("");
    const [appName, setAppName] = useState("");
    const [platform, setPlatform] = useState<string>("all");
    const [country, setCountry] = useState<string>("all");

    const [isLoading, setIsLoading] = useState(false);
    const [metricsData, setMetricsData] = useState<AggregatedMetricsResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleChangeGame = (gameId: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("gameId", gameId);
        window.history.pushState({}, "", url.toString());
        setGameIdSelected(gameId)
    }

    const handleChangeGameName = (gameName: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("gameName", gameName);
        window.history.pushState({}, "", url.toString());
        setAppName(gameName)
    }

    const handleChangeCountry = (country: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("country", country);
        window.history.pushState({}, "", url.toString());
        setCountry(country)
    };

    const fetchMetrics = async () => {
        // Validation based on metric type
        if (metricType === "regular") {
            if (!targetId.trim() || !targetType || !reportDate) {
                toast.error("Please fill in all required fields");
                return;
            }
        } else if (metricType === "game") {
            if (!appName.trim() || !platform || !country || !reportDate) {
                toast.error("Please fill in all required fields for game metrics");
                return;
            }
        }

        setIsLoading(true);
        setError(null);
        setMetricsData(null);

        try {
            let apiParams: any = {};
            let data;

            if (metricType === "game") {
                apiParams = {
                    app_name: appName.trim(),
                    platform: platform,
                    ip2_country_code: country,
                    report_date: reportDate,
                };

                // Only include timeframe if it has a meaningful value
                if (timeframe !== null && timeframe !== undefined) {
                    apiParams.timeframe = timeframe;
                }

                data = await getAggregatedGameMetrics(apiParams);
            } else {
                apiParams = {
                    target_id: targetId.trim(),
                    target_type: targetType,
                    report_date: reportDate,
                };

                // Only include timeframe if it has a meaningful value
                if (timeframe !== null && timeframe !== undefined) {
                    apiParams.timeframe = timeframe;
                }

                data = await getAggregatedMetrics(apiParams);
            }

            setMetricsData(data);
            toast.success(`${metricType === "game" ? "Game" : "Regular"} metrics fetched successfully`);
        } catch (err: any) {
            let errorMessage = "Failed to fetch metrics";

            // Handle axios errors
            if (err.response?.data?.detail) {
                errorMessage = err.response.data.detail;
            } else if (err.message) {
                errorMessage = err.message;
            }

            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const formatMetricKey = (key: string) => {
        // Convert snake_case to readable format
        return key
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const formatMetricValue = (value: number, key: string) => {
        // Format based on metric type
        if (value === null || value === undefined) {
            return "N/A";
        } else if (key.includes('spend') || key.includes('cpc') || key.includes('cpm') || key.includes('cpi')) {
            return `$${value.toFixed(2)}`;
        } else if (key.includes('ctr')) {
            return `${(value * 100).toFixed(2)}%`;
        } else if (key.includes('rate') && value < 1) {
            return `${(value * 100).toFixed(2)}%`;
        } else if (Number.isInteger(value)) {
            return value.toLocaleString();
        } else {
            return value.toFixed(2);
        }
    };

    const getMetricCategory = (key: string) => {
        if (key.includes('total_')) return 'Total Metrics';
        if (key.includes('avg_')) return 'Average Metrics';
        return 'Other Metrics';
    };

    // Define consistent metric ordering
    const METRIC_ORDER = [
        'spend',
        'clicks',
        'installs',
        'impressions',
        'cpc',
        'cpi',
        'cpm',
        'ctr',
        'cti',
    ];

    const getMetricType = (key: string) => {
        // Remove prefixes to get the base metric type
        return key.replace(/^(total_|avg_)/, '').replace(/_\d+d$/, '');
    };

    const sortMetricsByOrder = (metrics: { [key: string]: number }) => {
        return Object.entries(metrics).sort(([keyA], [keyB]) => {
            const indexA = METRIC_ORDER.indexOf(getMetricType(keyA));
            const indexB = METRIC_ORDER.indexOf(getMetricType(keyB));

            // Return difference in indices, with fallback to alphabetical
            return (indexA === -1 ? Infinity : indexA) - (indexB === -1 ? Infinity : indexB) ||
                keyA.localeCompare(keyB);
        });
    };

    const groupMetricsByCategory = (metrics: Record<string, number>) => {
        const groups: { [category: string]: { [key: string]: number } } = {};

        Object.entries(metrics).forEach(([key, value]) => {
            const category = getMetricCategory(key);
            if (!groups[category]) {
                groups[category] = {};
            }
            groups[category][key] = value;
        });

        return groups;
    };

    // Define category order to ensure consistent display
    const CATEGORY_ORDER = ['Total Metrics', 'Average Metrics', 'Other Metrics'];

    const sortCategoriesByOrder = (categories: { [category: string]: { [key: string]: number } }) => {
        return Object.entries(categories).sort(([categoryA], [categoryB]) => {
            const indexA = CATEGORY_ORDER.indexOf(categoryA);
            const indexB = CATEGORY_ORDER.indexOf(categoryB);

            if (indexA !== -1 && indexB !== -1) {
                return indexA - indexB;
            }

            if (indexA !== -1) return -1;
            if (indexB !== -1) return 1;

            return categoryA.localeCompare(categoryB);
        });
    };

    const getTimeframeLabel = (timeframeKey: string) => {
        const timeframeMap: { [key: string]: string } = {
            '1': '1 Day',
            '3': '3 Days',
            '7': '7 Days',
            '15': '15 Days',
            '30': '30 Days',
            '60': '60 Days'
        };
        return timeframeMap[timeframeKey] || `${timeframeKey} Days`;
    };

    const resetForm = () => {
        setTargetId("");
        setTargetType(TARGET_TYPES[0].value);
        setReportDate(new Date().toISOString().split('T')[0]);
        setTimeframe(7);

        // Reset game metrics fields
        setAppName("");
        setPlatform("all");
        setCountry("all");

        setMetricsData(null);
        setError(null);
    };

    const handleMetricTypeChange = (newMetricType: string) => {
        setMetricType(newMetricType);
        // Reset data when switching metric types
        setMetricsData(null);
        setError(null);
    };

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Metrics Dashboard</h1>
                <p className="text-muted-foreground mt-2">
                    Retrieve aggregated metrics for campaigns, ad sets, or ads with configurable timeframes.
                </p>
            </div>

            {/* Metric Type Tabs */}
            <Tabs value={metricType} onValueChange={handleMetricTypeChange} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="regular">Regular Metrics</TabsTrigger>
                    <TabsTrigger value="game">Game Metrics</TabsTrigger>
                </TabsList>

                {/* Regular Metrics Tab */}
                <TabsContent value="regular" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Fetch Regular Metrics</CardTitle>
                            <CardDescription>
                                Enter the target details to retrieve regular aggregated metrics data.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="target-id">Target ID *</Label>
                                    <Input
                                        id="target-id"
                                        placeholder="Enter target ID"
                                        value={targetId}
                                        onChange={(e) => setTargetId(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="target-type">Target Type *</Label>
                                    <Select value={targetType} onValueChange={(value) => setTargetType(value)}>
                                        <SelectTrigger id="target-type">
                                            <SelectValue placeholder="Select target type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {TARGET_TYPES.map((type) => (
                                                <SelectItem key={type.value} value={type.value}>
                                                    {type.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="report-date">Report Date *</Label>
                                    <Input
                                        id="report-date"
                                        type="date"
                                        value={reportDate ? new Date(reportDate).toISOString().split('T')[0] : ""}
                                        onChange={(e) => setReportDate(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="timeframes">Window Days</Label>
                                    <Select
                                        value={timeframe === null ? "null" : timeframe.toString()}
                                        onValueChange={(value) => {
                                            if (value === "null") {
                                                setTimeframe(null);
                                            } else {
                                                setTimeframe(parseInt(value));
                                            }
                                        }}
                                    >
                                        <SelectTrigger id="timeframes">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {TIMEFRAMES.map((timeframe) => (
                                                <SelectItem
                                                    key={timeframe.value === null ? "null" : timeframe.value.toString()}
                                                    value={timeframe.value === null ? "null" : timeframe.value.toString()}
                                                >
                                                    {timeframe.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={fetchMetrics}
                                    disabled={isLoading || !targetId.trim() || !targetType}
                                    className="flex-1 md:flex-none"
                                >
                                    {isLoading ? "Fetching Regular Metrics..." : "Fetch Regular Metrics"}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={resetForm}
                                    disabled={isLoading}
                                >
                                    Reset
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Game Metrics Tab */}
                <TabsContent value="game" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Fetch Game Metrics</CardTitle>
                            <CardDescription>
                                Enter the game details to retrieve game-specific aggregated metrics data.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="app-name" className="block w-full">App Name *</Label>
                                    <GameSelector games={games}
                                        handleChangeGame={handleChangeGame}
                                        handleChangeGameName={handleChangeGameName}
                                        defaultGameId={appName} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="platform" className="block w-full">Platform *</Label>
                                    <Select value={platform} onValueChange={setPlatform}>
                                        <SelectTrigger className="dark:bg-input/40 dark:border-input">
                                            <SelectValue placeholder="Select platform" />
                                        </SelectTrigger>
                                        <SelectContent className="dark:bg-background dark:border-input">
                                            <SelectItem value="ios" className="dark:text-foreground dark:focus:bg-accent/50">IOS</SelectItem>
                                            <SelectItem value="and" className="dark:text-foreground dark:focus:bg-accent/50">AND</SelectItem>
                                            <SelectItem value="all" className="dark:text-foreground dark:focus:bg-accent/50">All</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="country-code" className="block w-full">Country *</Label>
                                    <CountrySelector
                                        countries={filteredCountries}
                                        handleChangeCountry={handleChangeCountry}
                                        defaultCountry={country}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="game-report-date">Report Date *</Label>
                                    <Input
                                        id="game-report-date"
                                        type="date"
                                        value={reportDate ? new Date(reportDate).toISOString().split('T')[0] : ""}
                                        onChange={(e) => setReportDate(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="game-timeframes">Window Days</Label>
                                    <Select
                                        value={timeframe === null ? "null" : timeframe.toString()}
                                        onValueChange={(value) => {
                                            if (value === "null") {
                                                setTimeframe(null);
                                            } else {
                                                setTimeframe(parseInt(value));
                                            }
                                        }}
                                    >
                                        <SelectTrigger id="game-timeframes">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {TIMEFRAMES.map((timeframe) => (
                                                <SelectItem
                                                    key={timeframe.value === null ? "null" : timeframe.value.toString()}
                                                    value={timeframe.value === null ? "null" : timeframe.value.toString()}
                                                >
                                                    {timeframe.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={fetchMetrics}
                                    disabled={isLoading || !appName.trim() || !platform || !country}
                                    className="flex-1 md:flex-none"
                                >
                                    {isLoading ? "Fetching Game Metrics..." : "Fetch Game Metrics"}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={resetForm}
                                    disabled={isLoading}
                                >
                                    Reset
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Error Display */}
            {error && (
                <Card className="border-destructive">
                    <CardHeader>
                        <CardTitle className="text-destructive">Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-destructive">{error}</p>
                    </CardContent>
                </Card>
            )}

            {/* Metrics Display */}
            {metricsData && metricsData.metrics && Object.keys(metricsData.metrics).length > 0 && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-semibold">
                            {metricType === "game" ? "Game Metrics" : "Regular Metrics"} Results
                        </h2>
                        <Badge variant="secondary">
                            {Object.keys(metricsData.metrics).length} timeframe{Object.keys(metricsData.metrics).length > 1 ? 's' : ''} available
                        </Badge>
                    </div>

                    <Tabs defaultValue={Object.keys(metricsData.metrics)[0]} className="w-full">
                        <TabsList className="flex flex-wrap gap-1">
                            {Object.keys(metricsData.metrics)
                                .sort((a, b) => parseInt(a) - parseInt(b))
                                .map((timeframeKey) => (
                                    <TabsTrigger key={timeframeKey} value={timeframeKey}>
                                        {getTimeframeLabel(timeframeKey)}
                                    </TabsTrigger>
                                ))}
                        </TabsList>

                        {Object.entries(metricsData.metrics)
                            .sort(([a], [b]) => parseInt(a) - parseInt(b))
                            .map(([timeframeKey, timeframeMetrics]) => (
                                <TabsContent key={timeframeKey} value={timeframeKey} className="space-y-4">
                                    {Object.keys(timeframeMetrics).length === 0 ? (
                                        <Card>
                                            <CardContent className="py-12">
                                                <div className="text-center text-muted-foreground">
                                                    <p>No metrics available for {getTimeframeLabel(timeframeKey)} timeframe</p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        sortCategoriesByOrder(groupMetricsByCategory(timeframeMetrics)).map(([category, metrics]) => (
                                            <Card key={category}>
                                                <CardHeader>
                                                    <CardTitle className="text-lg">{category}</CardTitle>
                                                    <CardDescription>
                                                        {getTimeframeLabel(timeframeKey)} timeframe metrics
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4">
                                                        {sortMetricsByOrder(metrics).map(([key, value]) => (
                                                            <div
                                                                key={key}
                                                                className="flex flex-col space-y-1 p-3 bg-muted/50 rounded-lg"
                                                            >
                                                                <Label className="text-sm font-medium text-muted-foreground">
                                                                    {formatMetricKey(key)}
                                                                </Label>
                                                                <span className="text-lg font-semibold">
                                                                    {formatMetricValue(value, key)}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))
                                    )}
                                </TabsContent>
                            ))}
                    </Tabs>
                </div>
            )}

            {/* No Data State */}
            {!isLoading && !error && !metricsData && (
                <Card>
                    <CardContent className="py-12">
                        <div className="text-center text-muted-foreground">
                            <p className="text-lg mb-2">No metrics data</p>
                            <p>Enter target details above and click Fetch Metrics to view data.</p>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}