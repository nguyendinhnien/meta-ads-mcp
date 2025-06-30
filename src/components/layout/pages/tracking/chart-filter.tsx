"use client"

import "recharts"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Scatter, LabelList } from "recharts"
import { useState, useEffect, useCallback, useRef } from "react"
import { AlertCircleIcon, InfoIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import React from "react";
import { useChartContext } from "./ChartContext";
import { toast } from "sonner";
import { format } from "date-fns";
import { useFilterTrackingContext } from "./FilterContextTracking";
import { getTrackingChartApi, getLogActivitiesApi } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Define a default date for fallback
const defaultFromDate = new Date();

// Define the data type for metric configs
interface MetricConfig {
    label: string;
    key: string;
    formatter: (value: number) => string;
    yAxisFormatter: (value: number) => string;
    color: string;
    domain: [number, number | 'auto'];
}

// Define interface for annotation data
interface Annotation {
    date: string;
    target_id: string;
    description: string;
    rule_id: string;
    execution_id: string;
}

export const ChartFilter = ({ defaultMetric = "cpm", chartId = "default" }: { defaultMetric?: string; chartId?: string }) => {
    const searchParams = useSearchParams();
    const params = new URLSearchParams(searchParams.toString());

    const { filters } = useFilterTrackingContext();

    const [selectedMetric, setSelectedMetric] = useState(defaultMetric);
    const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
    const [chartData, setChartData] = useState<any[]>([]);
    const [activityData, setActivityData] = useState<any[]>([]);
    const [showAllDots, setShowAllDots] = useState(true);
    const [showAllActivity, setShowAllActivity] = useState(true);
    const [seriesData, setSeriesData] = useState<any[]>([]);
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    const [selectedTooltipKey, setSelectedTooltipKey] = useState<string | null>(null);
    const [visibleCampaigns, setVisibleCampaigns] = useState<Record<string, boolean>>({});
    const [popupInfo, setPopupInfo] = useState<{ x: number; y: number; payload: any } | null>(null);
    const chartContainerRef = useRef<HTMLDivElement>(null);

    const { setRefreshFunction } = useChartContext();

    // Track last hovered label and coordinates for popup on click
    const [lastActiveLabel, setLastActiveLabel] = useState<string | null>(null);
    const [lastActiveX, setLastActiveX] = useState<number | null>(null);
    const [lastActiveY, setLastActiveY] = useState<number | null>(null);

    // Reset selected tooltip when toggling showAllDots or changing metrics/campaigns
    useEffect(() => {
        setSelectedTooltipKey(null);
    }, [showAllDots, selectedMetric, selectedCampaigns, filters]);

    // Sync visibleCampaigns with seriesData
    useEffect(() => {
        const ids = seriesData.map((c: any) => getTargetId(c));
        setVisibleCampaigns((prev) => {
            const updated: Record<string, boolean> = {};
            ids.forEach(id => {
                updated[id] = prev[id] !== undefined ? prev[id] : true;
            });
            return updated;
        });
    }, [seriesData, selectedCampaigns]);

    // Configuration for different metrics
    const metricConfigs: Record<string, MetricConfig> = {
        impressions: {
            label: "Impressions",
            key: "impressions",
            formatter: (value) => value.toLocaleString(),
            yAxisFormatter: (value) => value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value.toString(),
            color: "#8884d8",
            domain: [0, 'auto'],
        },
        clicks: {
            label: "Clicks",
            key: "clicks",
            formatter: (value) => value.toLocaleString(),
            yAxisFormatter: (value) => value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value.toString(),
            color: "#82ca9d",
            domain: [0, 'auto'],
        },
        conversions: {
            label: "Conversions",
            key: "conversions",
            formatter: (value) => value.toLocaleString(),
            yAxisFormatter: (value) => value.toString(),
            color: "#ffc658",
            domain: [0, 'auto'],
        },
        ctr: {
            label: "CTR (%)",
            key: "ctr",
            formatter: (value) => `${value.toFixed(2)}%`,
            yAxisFormatter: (value) => `${value.toFixed(1)}%`,
            color: "#ff7300",
            domain: [0, 100],
        },
        spend: {
            label: "Spend",
            key: "spend",
            formatter: (value) => `$${(value / 100).toLocaleString()}`,
            yAxisFormatter: (value) => (value / 100) >= 1000 ? `$${((value / 100) / 1000).toFixed(0)}K` : `$${(value / 100)}`,
            color: "#00C49F",
            domain: [0, 'auto'],
        },
        cpm: {
            label: "CPM",
            key: "cpm",
            formatter: (value) => `$${value.toFixed(2)}`,
            yAxisFormatter: (value) => `$${value.toFixed(1)}`,
            color: "#0088FE",
            domain: [0, 'auto'],
        },
        cpc: {
            label: "CPC",
            key: "cpc",
            formatter: (value) => `$${value.toFixed(2)}`,
            yAxisFormatter: (value) => `$${value.toFixed(1)}`,
            color: "#FFBB28",
            domain: [0, 'auto'],
        },
        installs: {
            label: "Installs",
            key: "installs",
            formatter: (value) => value.toLocaleString(),
            yAxisFormatter: (value) => value.toString(),
            color: "#FF8042",
            domain: [0, 'auto'],
        },
        cpi: {
            label: "CPI",
            key: "cpi",
            formatter: (value) => `$${value.toFixed(2)}`,
            yAxisFormatter: (value) => `$${value.toFixed(1)}`,
            color: "#8884D8",
            domain: [0, 'auto'],
        },
        cti: {
            label: "CTI",
            key: "cti",
            formatter: (value) => `$${value.toFixed(2)}`,
            yAxisFormatter: (value) => `$${value.toFixed(1)}`,
            color: "#FF6B6B",
            domain: [0, 'auto'],
        },
    };

    const fetchData = async (value?: string) => {
        try {
            const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

            console.log("Fetching data from API with filters:", selectedMetric, selectedCampaigns, JSON.stringify(filters));

            const response = await getTrackingChartApi({
                startDate: fromDate,
                endDate: toDate,
                metrics: value ? value : selectedMetric, // Use selected metric
                campaignIds: selectedCampaigns.length > 0 ? selectedCampaigns.join(",") : undefined,
                granularity: "daily", // todo update later
                app: filters.gameId === "" ? undefined : filters.gameId, // Use selected game
                platform: filters.platform === "all" ? undefined : filters.platform,
                country: filters.country === "all" ? undefined : filters.country,
                deliveryStatus: filters.status === "all" ? undefined : filters.status,
                entityTypes: filters.selectedEntityTypes,
                campaignNamesContains: filters.campaignNamesContains || undefined,
            });

            return response;
        } catch (error) {
            console.error("Error fetching campaigns data:", error);
            return null;
        }
    };

    const loadActivityData = async () => {
        try {
            const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

            console.log("Fetching activity from API with filters:", fromDate, toDate);

            const response = await getLogActivitiesApi({
                startDate: fromDate,
                endDate: toDate,
            });

            return response;
        } catch (error) {
            console.error("Error fetching campaigns data:", error);
            return null;
        }
    };

    // Process data for the chart when metric or campaigns change
    useEffect(() => {
        const fetchChartData = async () => {
            try {
                // Fetch data from API - removed the selectedCampaigns.length === 0 check
                const response = await fetchData();

                // Check if response is valid
                if (!response || !response.series || response.series.length === 0) {
                    console.warn("No series data available in the response.");
                    setChartData([]);
                    setSeriesData([]);
                    setAnnotations([]);
                    return;
                }

                // Save the series data for reference in other components
                setSeriesData(response.series);

                // Store annotations if present
                if (response.annotations && Array.isArray(response.annotations)) {
                    response.annotations.forEach((anno: any) => {
                        anno.date = "2025-04-16"
                    })
                    setAnnotations(response.annotations);
                } else {
                    setAnnotations([]);
                }

                // Fetch activity data
                const activityResponse = await loadActivityData();
                const dataActivity = activityResponse?.activities || [];
                if (dataActivity && Array.isArray(dataActivity)) {
                    setActivityData(dataActivity);
                    console.log("Activity data loaded:", dataActivity);
                } else {
                    setActivityData([]);
                    console.log("No activity data found");
                }

                const getId = (campaign: any) => getTargetId(campaign);

                // Get filter date range
                const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
                const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

                // Generate all dates in the filter range
                const allDatesInRange = new Set<string>();
                const currentDate = new Date(fromDate);
                const endDate = new Date(toDate);

                while (currentDate <= endDate) {
                    allDatesInRange.add(format(currentDate, "yyyy-MM-dd"));
                    currentDate.setDate(currentDate.getDate() + 1);
                }

                // Also gather dates from campaign data
                const campaignDates = new Set<string>();
                response.series.forEach((campaign: any) => {
                    if (campaign.data && Array.isArray(campaign.data)) {
                        campaign.data.forEach((dataPoint: any) => {
                            if (dataPoint.date) {
                                campaignDates.add(dataPoint.date);
                            }
                        });
                    }
                });

                // Combine all dates (campaign dates + filter range dates)
                const allDates = new Set([...allDatesInRange, ...campaignDates]);

                // Convert to sorted array
                const sortedDates = Array.from(allDates).sort();

                // Build newChartData in the requested format
                const newChartData = sortedDates.map((date) => {
                    const result: Record<string, any> = {
                        date: date,
                        formattedDate: format(new Date(date), "MMM dd"),
                    };

                    // Add activity data for this date
                    const dateActivities = dataActivity.filter((activity: any) => {
                        const activityDate = activity.created_time?.split(' ')[0] || activity.created_time;
                        const matches = activityDate === date;
                        if (matches) {
                            console.log(`Activity matched for date ${date}:`, activity);
                        }
                        return matches;
                    });

                    if (dateActivities.length > 0) {
                        result.hasActivity = true;
                        result.activities = dateActivities;
                        console.log(`Added ${dateActivities.length} activities for date ${date}`);
                    }

                    response.series.forEach((campaign: any) => {
                        const id = getId(campaign);
                        if (!id) return;

                        // Find the data point for this date
                        const dataPoint = campaign.data?.find((d: any) => d.date === date);

                        // Use selectedMetric or fallback to first metric found
                        let value = 0;
                        if (dataPoint) {
                            if (typeof dataPoint[selectedMetric] === "number") {
                                value = dataPoint[selectedMetric];
                            } else {
                                // fallback: use first numeric value in dataPoint (for robustness)
                                const firstMetric = Object.values(dataPoint).find(v => typeof v === "number");
                                value = typeof firstMetric === "number" ? firstMetric : 0;
                            }
                        }
                        result[id] = value;

                        // Optionally, add annotation markers if needed (as in your original logic)
                        if (response.annotations && Array.isArray(response.annotations)) {
                            const dateAnnotations = response.annotations.filter((anno: Annotation) => {
                                const annoDate = anno.date.split(' ')[0];
                                return (anno.target_id === id) && annoDate === date;
                            });
                            if (dateAnnotations && dateAnnotations.length > 0) {
                                result[`${id}_hasAnnotation`] = true;
                                result[`${id}_annotations`] = dateAnnotations;
                            }
                        }
                    });

                    return result;
                });

                console.log("Processed chart data:", newChartData);
                // Force a new array reference to trigger re-render
                setChartData([...newChartData]);
            } catch (error) {
                console.error("Error fetching chart data:", error);
                setChartData([]);
            }
        };

        fetchChartData();
    }, [selectedMetric, selectedCampaigns, filters]);

    // Memoize the refresh function to prevent unnecessary re-registrations
    const refreshFunction = useCallback(async () => {
        console.info("ChartFilter", "Refreshing chart data...");
        try {
            const loadingToast = toast.loading("Refreshing chart data...");

            const response = await fetchData();

            // Check if response is valid
            if (!response || !response.series || response.series.length === 0) {
                console.warn("No series data available in the response.");
                setChartData([]);
                setSeriesData([]);
                setAnnotations([]);
                toast.dismiss(loadingToast);
                toast.warning("No chart data available");
                return;
            }

            // Save the series data for reference in other components
            setSeriesData(response.series);

            // Store annotations if present
            if (response.annotations && Array.isArray(response.annotations)) {
                response.annotations.forEach((anno: any) => {
                    anno.date = "2025-04-16"
                })
                setAnnotations(response.annotations);
            } else {
                setAnnotations([]);
            }

            // Fetch activity data
            const activityResponse = await loadActivityData();
            const dataActivity = activityResponse?.activities || [];
            if (dataActivity && Array.isArray(dataActivity)) {
                setActivityData(dataActivity);
                console.log("Activity data loaded:", dataActivity);
            } else {
                setActivityData([]);
                console.log("No activity data found");
            }

            const getId = (campaign: any) => getTargetId(campaign);

            // Get filter date range
            const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

            // Generate all dates in the filter range
            const allDatesInRange = new Set<string>();
            const currentDate = new Date(fromDate);
            const endDate = new Date(toDate);

            while (currentDate <= endDate) {
                allDatesInRange.add(format(currentDate, "yyyy-MM-dd"));
                currentDate.setDate(currentDate.getDate() + 1);
            }

            // Also gather dates from campaign data
            const campaignDates = new Set<string>();
            response.series.forEach((campaign: any) => {
                if (campaign.data && Array.isArray(campaign.data)) {
                    campaign.data.forEach((dataPoint: any) => {
                        if (dataPoint.date) {
                            campaignDates.add(dataPoint.date);
                        }
                    });
                }
            });

            // Combine all dates (campaign dates + filter range dates)
            const allDates = new Set([...allDatesInRange, ...campaignDates]);

            // Convert to sorted array
            const sortedDates = Array.from(allDates).sort();

            // Build newChartData in the requested format
            const newChartData = sortedDates.map((date) => {
                const result: Record<string, any> = {
                    date: date,
                    formattedDate: format(new Date(date), "MMM dd"),
                };

                // Add activity data for this date
                const dateActivities = dataActivity.filter((activity: any) => {
                    const activityDate = activity.created_time?.split(' ')[0] || activity.created_time;
                    const matches = activityDate === date;
                    if (matches) {
                        console.log(`Activity matched for date ${date}:`, activity);
                    }
                    return matches;
                });

                if (dateActivities.length > 0) {
                    result.hasActivity = true;
                    result.activities = dateActivities;
                    console.log(`Added ${dateActivities.length} activities for date ${date}`);
                }

                response.series.forEach((campaign: any) => {
                    const id = getId(campaign);
                    if (!id) return;

                    // Find the data point for this date
                    const dataPoint = campaign.data?.find((d: any) => d.date === date);

                    // Use selectedMetric or fallback to first metric found
                    let value = 0;
                    if (dataPoint) {
                        if (typeof dataPoint[selectedMetric] === "number") {
                            value = dataPoint[selectedMetric];
                        } else {
                            // fallback: use first numeric value in dataPoint (for robustness)
                            const firstMetric = Object.values(dataPoint).find(v => typeof v === "number");
                            value = typeof firstMetric === "number" ? firstMetric : 0;
                        }
                    }
                    result[id] = value;

                    // Optionally, add annotation markers if needed (as in your original logic)
                    if (response.annotations && Array.isArray(response.annotations)) {
                        const dateAnnotations = response.annotations.filter((anno: Annotation) => {
                            const annoDate = anno.date.split(' ')[0];
                            return (anno.target_id === id) && annoDate === date;
                        });
                        if (dateAnnotations && dateAnnotations.length > 0) {
                            result[`${id}_hasAnnotation`] = true;
                            result[`${id}_annotations`] = dateAnnotations;
                        }
                    }
                });

                return result;
            });

            console.log("Processed chart data:", newChartData);
            // Force a new array reference to trigger re-render
            setChartData([...newChartData]);

            console.warn("Chart & activity data updated successfully", dataActivity);
            toast.dismiss(loadingToast);
            toast.success("Chart & activity data updated successfully");

        } catch (error) {
            console.error("Error refreshing chart:", error);
            setChartData([]);
            setActivityData([]);
            toast.error("Failed to refresh chart data");
        }
    }, [selectedMetric, selectedCampaigns, filters]);

    // Register the refresh function
    useEffect(() => {
        console.log("Registering chart refresh function for chartId:", chartId);
        setRefreshFunction(chartId, refreshFunction);

        // Optional: Clean up on unmount
        return () => {
            setRefreshFunction(chartId, async () => { });
        };
    }, [refreshFunction, setRefreshFunction, chartId]);

    // Function to toggle tooltip visibility
    const toggleTooltip = (tooltipKey: string) => {
        if (selectedTooltipKey === tooltipKey) {
            setSelectedTooltipKey(null);
        } else {
            setSelectedTooltipKey(tooltipKey);
        }
    };

    // Create a color map for campaigns
    const generateColor = (index: number) => {
        const colors = [
            "#6366f1", // Indigo
            "#22c55e", // Green
            "#eab308", // Amber
            "#ec4899", // Pink
            "#3b82f6", // Blue
            "#14b8a6", // Teal
            "#f97316", // Orange
            "#8b5cf6", // Violet
            "#06b6d4", // Cyan
            "#ef4444", // Red
            "#0ea5e9", // Sky
            "#a855f7", // Purple
            "#10b981", // Emerald
            "#facc15", // Yellow
            "#fb923c", // Warm Orange
            "#e11d48", // Rose
            "#4ade80", // Light Green
            "#f472b6", // Light Pink
            "#2dd4bf", // Light Teal
            "#60a5fa", // Light Blue
        ];
        return colors[index % colors.length];
    };

    // Get the configuration of the current metric
    const currentMetric = metricConfigs[selectedMetric] || metricConfigs.impressions;

    // Custom formatter for tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            // Get the data point to check for activities
            const dataPoint = payload[0]?.payload;
            const hasActivity = dataPoint?.hasActivity;
            const activities = dataPoint?.activities || [];

            return (
                <div className="p-3 bg-white dark:bg-black border rounded shadow-lg max-w-2xl">
                    <p className="text-sm font-semibold mb-2 border-b pb-1">{label}</p>

                    <div className={hasActivity && activities.length > 0 && showAllActivity ? "grid grid-cols-2 gap-4" : ""}>
                        {/* Activities Column */}
                        {hasActivity && activities.length > 0 && showAllActivity && (
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
                                <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1 flex items-center">
                                    <AlertCircleIcon size={12} className="mr-1" />
                                    Activities ({activities.length})
                                </div>
                                <div className="space-y-2">
                                    {activities.map((activity: any, index: number) => (
                                        <div key={index} className="text-xs text-blue-600 dark:text-blue-400 pl-2 border-l-2 border-blue-300">
                                            <div className="whitespace-pre-line">
                                                {formatActivityDetails(activity.activity_details, activity)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Chart Data Column */}
                        <div className={hasActivity && activities.length > 0 && showAllActivity ? "" : "w-full"}>
                            {payload.map((entry: any, index: number) => {
                            // Ignore annotation helper fields in tooltip display but use their data
                                if (entry.dataKey.includes('_hasAnnotation') || entry.dataKey.includes('_annotations') || entry.dataKey === 'hasActivity' || entry.dataKey === 'activities') {
                                    return null;
                                }

                                // Find campaign and get its name
                                const campaign = seriesData.find((s: any) => getTargetId(s) === entry.dataKey);
                                const campaignName = campaign ? getTargetName(campaign) : entry.dataKey;

                                // Check if this point has annotations
                                const hasAnnotation = payload.find((p: any) =>
                                    p.dataKey === `${entry.dataKey}_hasAnnotation` && p.value === true);

                                // Get annotation data
                                const annotationData = payload.find((p: any) =>
                                    p.dataKey === `${entry.dataKey}_annotations`);

                                return (
                                    <div key={`item-${index}`} className="mb-2 last:mb-0">
                                        <div className="flex items-center">
                                            <div
                                                className="w-3 h-3 rounded-full mr-2"
                                                style={{ backgroundColor: entry.color }}
                                            />
                                            <span className="text-sm font-medium">{campaignName}:</span>
                                            <span className="text-sm ml-1 font-medium">
                                                {typeof entry.value === 'number' ? currentMetric.formatter(entry.value) : 'N/A'}
                                            </span>
                                            {hasAnnotation && (
                                                <InfoIcon size={14} className="ml-1 text-blue-500" />
                                            )}
                                        </div>

                                        {hasAnnotation && annotationData && annotationData.value && (
                                            <div className="ml-5 mt-2 text-xs">
                                                <div className="p-2 bg-blue-50 dark:bg-gray-900/30 rounded border border-blue-100 dark:border-gray-200">
                                                    {Array.isArray(annotationData.value) && (
                                                        <div>
                                                            <div className="font-semibold mb-1 text-gray-700 dark:text-gray-300">
                                                                {annotationData.value.length > 0 ? `${annotationData.value.length} changes:` : 'No changes'}
                                                            </div>
                                                            {annotationData.value.map((anno: any, i: number) => (
                                                                <div key={i} className="mb-1 last:mb-0 pl-2 border-l-2 border-blue-300">
                                                                    {anno.description}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            );
        }
        return null;
    };

    // Create custom dot for rendering annotation points with tooltips
    const CustomizedDot = (props: any) => {
        const { cx, cy, payload, dataKey, stroke } = props;

        // Check if this point has an annotation
        const hasAnnotation = payload[`${dataKey}_hasAnnotation`];
        const annotations = payload[`${dataKey}_annotations`];

        // Check if this date has activities
        const hasActivity = payload.hasActivity;

        // If this is not the actual data point (but an annotation helper field), don't render anything
        if (typeof dataKey !== "string" || dataKey.includes('_hasAnnotation') || dataKey.includes('_annotations')) {
            return null;
        }

        const tooltipKey = `${dataKey}_${payload.date}`;

        // On click, show popup at this position
        const handleDotClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            setPopupInfo({ x: cx, y: cy, payload });
        };

        // If showing all dots or this point has an annotation or activity, render a dot
        if (showAllDots || hasAnnotation || (hasActivity && showAllActivity)) {
            // Nếu có annotation và hiển thị tooltip (do Show All Changes hoặc đã click)
            if (hasAnnotation && (showAllDots || selectedTooltipKey === tooltipKey)) {
                return (
                    <g>
                        <circle
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill="#fff"
                            stroke={stroke}
                            strokeWidth={2}
                            onClick={handleDotClick}
                            style={{ cursor: 'pointer' }}
                        />
                        {(showAllDots || selectedTooltipKey === tooltipKey) && (
                            <foreignObject
                                x={cx - 60}
                                y={cy + 8}
                                width={120}
                                height={50}
                                style={{ overflow: 'visible', pointerEvents: 'none' }}
                            >
                                <div
                                    style={{
                                        backgroundColor: 'white',
                                        border: '1px solid #ccc',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '11px',
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                                        maxWidth: '150px',
                                        position: 'relative',
                                        zIndex: 10
                                    }}
                                    className="dark:bg-gray-800 dark:border-gray-700 dark:text-gray-700"
                                >
                                    {/* <div className="font-semibold text-xs mb-1 truncate">{campaignName}</div> */}
                                    {annotations && annotations.length > 0 && (
                                        <div className="text-xs max-h-20 overflow-y-auto">
                                            {annotations.map((anno: any, i: number) => (
                                                <div key={i} className="mb-1 last:mb-0 border-l-2 border-blue-300 pl-2">
                                                    {anno.description.substring(0, 14)}{anno.description.length > 14 ? '...' : ''}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </foreignObject>
                        )}
                    </g>
                );
            }

            // Determine dot size and style based on what's present
            let dotSize = 3;
            let fillColor = stroke;
            let strokeColor = stroke;
            let strokeWidth = 0;

            if (hasAnnotation) {
                dotSize = 5;
                fillColor = "#fff";
                strokeColor = stroke;
                strokeWidth = 2;
            } else if (hasActivity) {
                dotSize = 4;
                fillColor = "#ef4444"; // Red for activities
                strokeColor = stroke;
                strokeWidth = 1;
            }

            return (
                <circle
                    cx={cx}
                    cy={cy}
                    r={dotSize}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    onClick={handleDotClick}
                    style={{ cursor: 'pointer' }}
                />
            );
        }

        return null;
    };

    const AllAnnotationsList = () => {
        if (!showAllDots || !annotations || annotations.length === 0) return null;

        const filteredAnnotations = selectedCampaigns.length > 0
            ? annotations.filter(anno => selectedCampaigns.includes(anno.target_id))
            : annotations;

        if (filteredAnnotations.length === 0) return null;

        const groupedAnnotations: Record<string, Annotation[]> = {};
        filteredAnnotations.forEach(anno => {
            if (!groupedAnnotations[anno.target_id]) {
                groupedAnnotations[anno.target_id] = [];
            }
            groupedAnnotations[anno.target_id].push(anno);
        });

        return (
            <div className="mt-4 border rounded-md p-4 bg-white dark:bg-input/30">
                <h3 className="text-md font-medium mb-3 flex items-center">
                    <AlertCircleIcon size={16} className="mr-2 text-blue-500" />
                    All Changes
                </h3>
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                    {Object.entries(groupedAnnotations).map(([campaignId, campaignAnnotations]) => {
                        // Sort annotations by date
                        const sortedAnnotations = [...campaignAnnotations].sort((a, b) =>
                            new Date(a.date).getTime() - new Date(b.date).getTime()
                        );

                        const campaign = seriesData.find(s => getTargetId(s) === campaignId);
                        if (!campaign) return null;

                        return (
                            <div key={campaignId} className="pb-3 last:pb-0 border-b last:border-b-0">
                                <h4 className="text-sm font-semibold mb-2">
                                    {getTargetName(campaign)}
                                </h4>
                                <div className="space-y-2">
                                    {sortedAnnotations.map((anno, i) => {
                                        // Format date to be more readable
                                        const annoDate = anno.date.split(' ')[0];
                                        const formattedDate = format(new Date(annoDate), "MMM dd, yyyy");

                                        return (
                                            <div key={i} className="flex">
                                                <div className="min-w-[120px] text-xs text-gray-500 dark:text-gray-400">
                                                    {formattedDate}
                                                </div>
                                                <div className="text-sm pl-3 border-l-2 border-blue-300 flex-1">
                                                    {anno.description}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    // Custom legend component to explain dot styles
    const ChartLegend = () => {
        const hasAnnotations = annotations && annotations.length > 0;
        const hasActivities = activityData && activityData.length > 0;

        if (!hasAnnotations && !hasActivities) return null;

        return (
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-400">
                {hasAnnotations && (
                    <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2 border-2 border-gray-400 bg-white"></div>
                        <span>Rule changes</span>
                    </div>
                )}
                {hasActivities && showAllActivity && (
                    <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2 bg-red-500"></div>
                        <span>Activities</span>
                    </div>
                )}
                {showAllDots && (
                    <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2 bg-gray-400"></div>
                        <span>All data points</span>
                    </div>
                )}
            </div>
        );
    };

    // Add these state variables at the top of your component
    const [minChartHeight, setMinChartHeight] = useState(320);
    const [heightPerCampaign, setHeightPerCampaign] = useState(40);

    // Enhanced height calculation function
    const getChartHeight = useCallback(() => {
        const visibleCampaignsCount = Object.values(visibleCampaigns).filter(Boolean).length;
        const baseHeight = minChartHeight;
        const extraHeight = Math.max(0, visibleCampaignsCount - 3) * heightPerCampaign;

        // Optional: cap maximum height
        const maxHeight = window.innerHeight * 0.8; // 80% of viewport height
        return Math.min(baseHeight + extraHeight, maxHeight);
    }, [visibleCampaigns, minChartHeight, heightPerCampaign]);

    // Optional: Add ResizeObserver for container-based height
    useEffect(() => {
        const container = document.querySelector('.chart-container');
        if (!container) return;

        const observer = new ResizeObserver(entries => {
            const [entry] = entries;
            if (entry) {
                // Update chart container height based on available space
                const availableHeight = entry.contentRect.height;
                setMinChartHeight(Math.max(320, availableHeight * 0.6));
            }
        });

        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    // Modify the metric selector part:
    const handleMetricChange = async (value: string) => {
        const loadingToast = toast.loading("Updating metric data...");

        try {
            // Update metric state first
            await new Promise<void>(resolve => {
                console.log("Changing metric to:", value);
                setSelectedMetric(value);
                requestAnimationFrame(() => resolve());
            });

            // Now fetch data with new metric
            const response = await fetchData(value);

            if (!response || !response.series || response.series.length === 0) {
                setChartData([]);
                setSeriesData([]);
                setAnnotations([]);
                toast.dismiss(loadingToast);
                toast.warning("No data available for selected metric");
                return;
            }

            // Process and update chart data
            await processChartData(response);

            toast.dismiss(loadingToast);
            toast.success("Chart updated successfully");
        } catch (error) {
            console.error("Error updating metric:", error);
            toast.dismiss(loadingToast);
            toast.error("Failed to update chart data");

            // Revert metric on error (optional)
            setSelectedMetric(prevMetric => prevMetric);
        } finally {
            // Ensure loading toast is dismissed
            toast.dismiss(loadingToast);
        }
    };

    // Extract the data processing logic into a separate function
    const processChartData = async (response: any) => {
        // Save the series data
        setSeriesData(response.series);

        // Process annotations
        if (response.annotations?.length) {
            response.annotations.forEach((anno: any) => {
                anno.date = "2025-04-16"
            });
            setAnnotations(response.annotations);
        } else {
            setAnnotations([]);
        }

        // Fetch activity data
        const activityResponse = await loadActivityData();
        const dataActivity = activityResponse?.activities || [];
        if (dataActivity && Array.isArray(dataActivity)) {
            setActivityData(dataActivity);
        } else {
            setActivityData([]);
        }

        const getId = (campaign: any) => getTargetId(campaign);

        // Get filter date range
        const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
        const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

        // Generate all dates in the filter range
        const allDatesInRange = new Set<string>();
        const currentDate = new Date(fromDate);
        const endDate = new Date(toDate);

        while (currentDate <= endDate) {
            allDatesInRange.add(format(currentDate, "yyyy-MM-dd"));
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Process dates from campaign data
        const campaignDates = new Set<string>();
        response.series.forEach((campaign: any) => {
            campaign.data?.forEach((dataPoint: any) => {
                if (dataPoint.date) {
                    campaignDates.add(dataPoint.date);
                }
            });
        });

        // Combine all dates (campaign dates + filter range dates)
        const allDates = new Set([...allDatesInRange, ...campaignDates]);

        // Sort dates
        const sortedDates = Array.from(allDates).sort();

        // Build chart data
        const newChartData = sortedDates.map((date) => {
            const result: Record<string, any> = {
                date,
                formattedDate: format(new Date(date), "MMM dd"),
            };

            // Add activity data for this date
            const dateActivities = dataActivity.filter((activity: any) => {
                const activityDate = activity.created_time?.split(' ')[0] || activity.created_time;
                const matches = activityDate === date;
                if (matches) {
                    console.log(`Activity matched for date ${date}:`, activity);
                }
                return matches;
            });

            if (dateActivities.length > 0) {
                result.hasActivity = true;
                result.activities = dateActivities;
                console.log(`Added ${dateActivities.length} activities for date ${date}`);
            }

            response.series.forEach((campaign: any) => {
                const id = getId(campaign);
                if (!id) return;

                const dataPoint = campaign.data?.find((d: any) => d.date === date);

                // Get value for current metric
                let value = 0;
                if (dataPoint) {
                    if (typeof dataPoint[selectedMetric] === "number") {
                        value = dataPoint[selectedMetric];
                    } else {
                        const firstMetric = Object.values(dataPoint).find(v => typeof v === "number");
                        value = typeof firstMetric === "number" ? firstMetric : 0;
                    }
                }
                result[id] = value;

                // Add annotations
                if (response.annotations?.length) {
                    const dateAnnotations = response.annotations.filter((anno: Annotation) => {
                        const annoDate = anno.date.split(' ')[0];
                        return (anno.target_id === id) && annoDate === date;
                    });
                    if (dateAnnotations.length > 0) {
                        result[`${id}_hasAnnotation`] = true;
                        result[`${id}_annotations`] = dateAnnotations;
                    }
                }
            });

            return result;
        });

        setChartData(newChartData);
    };

    // Add this helper function at the top of your component or in a separate utils file
    const getTargetId = (campaign: any): string => {
        let target_id = "";
        if (campaign.campaign_id) {
            target_id += campaign.campaign_id + "_";
        }
        if (campaign.adset_id) {
            target_id += campaign.adset_id + "_";
        }
        if (campaign.ad_id) {
            target_id += campaign.ad_id + "_";
        }
        return target_id;
    };
    const getTargetName = (campaign: any): string => {
        const parts = [];
        if (campaign.campaign_name) {
            parts.push(`Campaign: ${campaign.campaign_name}`);
        }
        if (campaign.adset_name) {
            parts.push(`Adset: ${campaign.adset_name}`);
        }
        if (campaign.ad_name) {
            parts.push(`Ad: ${campaign.ad_name}`);
        }
        return parts.join('\r\n');
    };

    // Function to format activity details for display
    const formatActivityDetails = (activityDetails: any, activity: any): string => {
        if (!activityDetails) return "No details available";

        // If it's already a string, return it
        if (typeof activityDetails === 'string') {
            return activityDetails;
        }

        // If it's an object, format based on action type
        if (typeof activityDetails === 'object') {
            const action = activityDetails.action;

            switch (action) {
                case "create_campaign":
                    let updateTextCampaign = `Create campaign: ${activityDetails.name}`;
                    if (activityDetails.daily_budget) {
                        updateTextCampaign += `\nBudget: $${activityDetails.daily_budget / 100}`;
                    }
                    return updateTextCampaign;

                case "create_adset":
                    let updateTextAdset = `Create adset: ${activityDetails.name}`;
                    if (activityDetails.daily_budget) {
                        updateTextAdset += `\nBudget: $${activityDetails.daily_budget / 100}`;
                    }
                    return updateTextAdset;

                case "update_campaign":
                    let updateText = `Update campaign: ${activity.campaign_name || activityDetails.name}`;
                    if (activity.campaign_name) {
                        updateText = `Update campaign: ${activity.campaign_name}`;
                    } else if (activityDetails.name) {
                        updateText = `Update campaign: ${activityDetails.name}`;
                    } else {
                        updateText = `Update campaign ID: ${activity.item_changed.campaign_id}`;
                    }

                    if (activityDetails.old_data) {
                        if (activityDetails.old_data.status && activityDetails.status) {
                            updateText += `\nUpdate status: ${activityDetails.old_data.status} → ${activityDetails.status}`;
                        } else if (activityDetails.old_data.daily_budget && activityDetails.daily_budget) {
                            updateText += `\nUpdate budget: $${activityDetails.old_data.daily_budget / 100} → $${activityDetails.daily_budget / 100}`;
                        }
                    } else if (activityDetails.status) {
                        updateText += `\nSet status: ${activityDetails.status}`;
                    }

                    return updateText;

                default:
                    // For other actions, show a generic format
                    const parts = [];
                    if (action) {
                        parts.push(`Action: ${action}`);
                    }
                    if (activityDetails.name) {
                        parts.push(`Name: ${activityDetails.name}`);
                    }
                    if (activityDetails.status) {
                        parts.push(`Status: ${activityDetails.status}`);
                    }
                    if (activityDetails.daily_budget) {
                        parts.push(`Budget: $${activityDetails.daily_budget / 100}`);
                    }

                    return parts.length > 0 ? parts.join('\n') : JSON.stringify(activityDetails);
            }
        }

        return String(activityDetails);
    };

    // Create activity points for the chart
    const createActivityPoints = useCallback(() => {
        if (!activityData || activityData.length === 0) return [];

        return activityData.map((activity: any) => {
            const activityDate = activity.created_time?.split(' ')[0] || activity.created_time;
            // Find the corresponding chart data point to get the Y position
            const chartPoint = chartData.find(point => point.date === activityDate);

            // Get the maximum value from all campaigns for this date to position activity above
            let maxValue = 0;
            if (chartPoint) {
                Object.keys(chartPoint).forEach(key => {
                    if (key !== 'date' && key !== 'formattedDate' && key !== 'hasActivity' && key !== 'activities' &&
                        !key.includes('_hasAnnotation') && !key.includes('_annotations')) {
                        const value = chartPoint[key];
                        if (typeof value === 'number' && value > maxValue) {
                            maxValue = value;
                        }
                    }
                });
            }

            return {
                date: activityDate,
                value: maxValue * 1.1, // Position slightly above the highest point
                details: formatActivityDetails(activity.activity_details, activity),
                activity: activity
            };
        });
    }, [activityData, chartData]);

    const ActivityTooltip = ({ active, payload, label }: any) => {
        if (!active || !payload?.length) return null;

        const activity = payload[0].payload;
        return (
            <div className="custom-tooltip">
                <p>{`Date: ${label}`}</p>
                <p>{`Details: ${activity.details}`}</p>
            </div>
        );
    };

    // Handler for mouse move to track the closest data point
    const handleChartMouseMove = (state: any) => {
        if (!state || !state.activeLabel || typeof state.chartX !== 'number' || typeof state.chartY !== 'number') return;
        setLastActiveLabel(state.activeLabel);
        setLastActiveX(state.chartX);
        setLastActiveY(state.chartY);
    };

    // Handler for click to show popup at last hovered position
    const handleChartClick = () => {
        if (!lastActiveLabel || lastActiveX == null || lastActiveY == null || !chartData.length) return;
        const idx = chartData.findIndex(d => d.formattedDate === lastActiveLabel);
        if (idx === -1) return;
        setPopupInfo({
            x: lastActiveX,
            y: lastActiveY,
            payload: chartData[idx],
        });
    };

    // Helper to render activity details with line breaks
    const renderActivityDetailsWithLineBreaks = (details: string) => {
        return details.split(/\r?\n/).map((line, idx) => (
            <React.Fragment key={idx}>
                {line}
                <br />
            </React.Fragment>
        ));
    };

    return (
        <div className="bg-muted/30 mx-4 mb-4 flex flex-col gap-4 rounded-xl">
            <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                <div className="flex flex-col gap-4 mb-4">
                    <div className="flex flex-row gap-4">
                        <div className="flex flex-col min-w-[120px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                                Metric
                            </label>
                            <Select value={selectedMetric} onValueChange={handleMetricChange}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select metric" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="impressions">Impressions</SelectItem>
                                    <SelectItem value="clicks">Clicks</SelectItem>
                                    <SelectItem value="ctr">CTR</SelectItem>
                                    <SelectItem value="spend">Spend</SelectItem>
                                    <SelectItem value="cpm">CPM</SelectItem>
                                    <SelectItem value="cpc">CPC</SelectItem>
                                    <SelectItem value="installs">Installs</SelectItem>
                                    <SelectItem value="cpi">CPI</SelectItem>
                                    <SelectItem value="cti">CTI</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex flex-col">
                                <label htmlFor="showAllDots" className="flex items-center text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-200">
                                    <input
                                        type="checkbox"
                                        id="showAllDots"
                                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                        checked={showAllDots}
                                        onChange={(e) => setShowAllDots(e.target.checked)}
                                    />
                                    <span className="ml-2">Show all changes</span>
                                </label>
                                <div className="text-xs text-gray-500 dark:text-gray-400 ml-6">
                                    Shows tooltips for all annotation points
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <label htmlFor="showAllActivity" className="flex items-center text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-200">
                                    <input
                                        type="checkbox"
                                        id="showAllActivity"
                                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                        checked={showAllActivity}
                                        onChange={(e) => setShowAllActivity(e.target.checked)}
                                    />
                                    <span className="ml-2">Show all activity</span>
                                </label>
                                <div className="text-xs text-gray-500 dark:text-gray-400 ml-6">
                                    Shows activity dots and tooltips
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* --- Campaign visibility toggles --- */}
                    {seriesData.length > 0 && (
                        <div className="flex flex-wrap gap-2 items-center mb-2">
                            {seriesData.map((campaign: any) => {
                                const targetId = getTargetId(campaign);
                                const targetName = getTargetName(campaign);

                                return (
                                    <button
                                        key={targetId}
                                        type="button"
                                        className={cn(
                                            "flex items-center px-2 py-1 rounded border text-xs font-medium transition",
                                            visibleCampaigns[targetId]
                                                ? "bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-900/20"
                                                : "bg-gray-100 border-gray-300 text-gray-400 dark:bg-gray-800/40"
                                        )}
                                        onClick={() =>
                                            setVisibleCampaigns((prev) => ({
                                                ...prev,
                                                [targetId]: !prev[targetId],
                                            }))
                                        }
                                        aria-pressed={visibleCampaigns[targetId]}
                                        title={getTargetName(campaign).replace(/\r?\n/g, ' ')}
                                    >
                                        {visibleCampaigns[targetId] ? (
                                            <EyeIcon className="w-4 h-4 mr-1" />
                                        ) : (
                                            <EyeOffIcon className="w-4 h-4 mr-1" />
                                        )}
                                        <span className="truncate max-w-[120px]">
                                            {targetName}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Update the chart container div */}
                <div
                    ref={chartContainerRef}
                    className={cn(
                        "transition-all duration-300 ease-in-out",
                        "min-h-[320px] w-full"
                    )}
                    style={{ height: `${getChartHeight()}px` }}
                    onClick={() => setPopupInfo(null)} // close popup on chart background click
                >
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                onMouseMove={handleChartMouseMove}
                                onClick={handleChartClick}
                            >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="formattedDate" tick={{ fontSize: 12 }} />
                                <YAxis
                                    tickFormatter={(value) =>
                                        currentMetric.yAxisFormatter(value)
                                    }
                                    width={60}
                                />
                                <Legend />

                                {/* Campaign Lines */}
                                {seriesData.map((campaign, index) => {
                                    const id = getTargetId(campaign);
                                    if (
                                        (selectedCampaigns.length > 0 &&
                                            !selectedCampaigns.includes(id)) ||
                                        !visibleCampaigns[id]
                                    ) {
                                        return null;
                                    }

                                    const campaignColor = generateColor(index);

                                    return (
                                        <React.Fragment key={id}>
                                            <Line
                                                type="monotone"
                                                dataKey={id}
                                                name={getTargetName(campaign)}
                                                stroke={campaignColor}
                                                strokeWidth={2}
                                                dot={<CustomizedDot />}
                                                activeDot={{
                                                    r: 8,
                                                    stroke: campaignColor,
                                                    strokeWidth: 2,
                                                    fill: "white",
                                                }}
                                                isAnimationActive={false}
                                            />
                                            {/* Optional: Hidden lines for annotations if needed */}
                                            <Line
                                                dataKey={`${id}_hasAnnotation`}
                                                name={`${id}_hasAnnotation`}
                                                stroke="none"
                                                dot={false}
                                                activeDot={false}
                                                isAnimationActive={false}
                                                legendType="none"
                                            />
                                            <Line
                                                dataKey={`${id}_annotations`}
                                                name={`${id}_annotations`}
                                                stroke="none"
                                                dot={false}
                                                activeDot={false}
                                                isAnimationActive={false}
                                                legendType="none"
                                            />
                                        </React.Fragment>
                                    );
                                })}

                                {/* Activity Log Dots */}
                                {showAllActivity && (
                                    <Scatter
                                        data={createActivityPoints()}
                                        name="Activity Log"
                                        fill="#ef4444"
                                        shape="circle"
                                    >
                                        <LabelList
                                            dataKey="details"
                                            position="top"
                                            content={({ x, y, value }) => {
                                                if (x == null || y == null || !value) return null;

                                                const yNumber = typeof y === "number" ? y : parseFloat(y); // Safely cast y to number

                                                return (
                                                    <text
                                                        x={x}
                                                        y={yNumber - 10}
                                                        textAnchor="middle"
                                                        fill="#666"
                                                        fontSize={10}
                                                    >
                                                        {String(value)}
                                                    </text>
                                                );
                                            }}
                                        />
                                    </Scatter>
                                )}
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center">
                                <p className="text-gray-500">
                                    No data available. Please select a metric.
                                </p>
                        </div>
                    )}
                    {/* Render popup if popupInfo is set */}
                    {popupInfo && (
                        (() => {
                            // Calculate left position to keep popup inside chart container
                            let left = popupInfo.x;
                            const popupWidth = 720;
                            const container = chartContainerRef.current;
                            if (container) {
                                const containerRect = container.getBoundingClientRect();
                                const relativeX = popupInfo.x;
                                if (relativeX + popupWidth > containerRect.width) {
                                    left = Math.max(0, relativeX - popupWidth);
                                }
                            }
                            return (
                                <div
                                    style={{
                                        position: 'absolute',
                                        left,
                                        top: 200, // Always at the top
                                        width: 720,
                                        height: 500,
                                        zIndex: 100,
                                        background: 'white',
                                        border: '1px solid #ccc',
                                        borderRadius: 8,
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                        padding: 16,
                                    }}
                                    onClick={e => e.stopPropagation()}
                                >
                                    <button
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            right: 8,
                                            background: 'transparent',
                                            border: 'none',
                                            cursor: 'pointer',
                                            fontSize: 16,
                                        }}
                                        onClick={() => setPopupInfo(null)}
                                        aria-label="Close"
                                    >
                                        ×
                                    </button>
                                    <div style={{ height: '100%', overflowY: 'auto', paddingRight: 8 }}>
                                        <p className="text-sm font-semibold mb-2 border-b pb-1">
                                            {popupInfo.payload.formattedDate || popupInfo.payload.date}
                                        </p>
                                        {popupInfo.payload.hasActivity && popupInfo.payload.activities && popupInfo.payload.activities.length > 0 ? (
                                            <div className="flex gap-4">
                                                {/* Activities Column */}
                                                <div className="flex-1 min-w-0 border-r pr-4">
                                                    <div className="font-semibold mb-2 text-blue-700">Activities</div>
                                                    <div className="space-y-2">
                                                        {popupInfo.payload.activities.map((activity: any, idx: number) => (
                                                            <div key={idx} className="text-xs text-blue-600 pl-2 border-l-2 border-blue-300 bg-blue-50/40 rounded py-1">
                                                                {renderActivityDetailsWithLineBreaks(formatActivityDetails(activity.activity_details, activity))}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                {/* Campaign Data Column */}
                                                <div className="flex-1 min-w-0 pl-4">
                                                    <div className="font-semibold mb-2 text-gray-700">Metric</div>
                                                    <div className="space-y-2">
                                                        {seriesData.map((campaign: any, index: number) => {
                                                            const id = getTargetId(campaign);
                                                            if (typeof popupInfo.payload[id] === 'undefined') return null;
                                                            const campaignColor = generateColor(index);
                                                            return (
                                                                <div key={id} className="flex items-center gap-2 bg-gray-50 rounded px-2 py-1">
                                                                    <div className="w-1.5 h-5 rounded bg-gray-300 mr-2" style={{ background: campaignColor }} />
                                                                    <span className="text-xs text-gray-700 break-words whitespace-pre-line" style={{ maxWidth: 400 }}>{getTargetName(campaign)}</span>
                                                                    <span className="ml-auto font-bold text-right text-sm min-w-[60px]">{currentMetric.formatter(popupInfo.payload[id])}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            // No activities, just show campaign data
                                            <div className="space-y-2">
                                                {seriesData.map((campaign: any, index: number) => {
                                                    const id = getTargetId(campaign);
                                                    if (typeof popupInfo.payload[id] === 'undefined') return null;
                                                    const campaignColor = generateColor(index);
                                                    return (
                                                        <div key={id} className="flex items-center gap-2 bg-gray-50 rounded px-2 py-1">
                                                            <div className="w-1.5 h-5 rounded bg-gray-300 mr-2" style={{ background: campaignColor }} />
                                                            <span className="text-xs text-gray-700 break-words whitespace-pre-line" style={{ maxWidth: 400 }}>{getTargetName(campaign)}</span>
                                                            <span className="ml-auto font-bold text-right text-sm min-w-[60px]">{currentMetric.formatter(popupInfo.payload[id])}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })()
                    )}
                </div>

                {/* Optional: Add a resize handle for manual height adjustment */}
                <div className="relative w-full h-2 cursor-ns-resize group">
                    <div className="absolute inset-x-0 h-1 bg-gray-200 dark:bg-gray-700 group-hover:bg-gray-300 dark:group-hover:bg-gray-600 transition-colors" />
                </div>

                <AllAnnotationsList />
                <ChartLegend />
            </div>
        </div>
    );
};