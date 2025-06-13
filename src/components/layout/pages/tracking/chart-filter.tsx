"use client"

import "recharts"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useState, useEffect, useCallback } from "react"
import { AlertCircleIcon, InfoIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import React from "react";
import { useChartContext } from "./ChartContext";
import { toast } from "sonner";

// Define a default date for fallback
const defaultFromDate = new Date();
import { CampaignMultiSelect } from "../asset-library/campaign-multi-selector";
import { format } from "date-fns";
import { useFilterTrackingContext } from "./FilterContextTracking";
import { getTrackingChartApi } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "@/components/ui/select";
import { Logger } from "@azure/msal-browser";
import { cn } from "@/lib/utils";
import { get } from "http";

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

export const ChartFilter = () => {
    const searchParams = useSearchParams();
    const params = new URLSearchParams(searchParams.toString());
    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";

    const { filters } = useFilterTrackingContext();

    const [selectedMetric, setSelectedMetric] = useState("cpm");
    const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
    const [chartData, setChartData] = useState<any[]>([]);
    const [showAllDots, setShowAllDots] = useState(false);
    const [seriesData, setSeriesData] = useState<any[]>([]);
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    const [selectedTooltipKey, setSelectedTooltipKey] = useState<string | null>(null);
    const [visibleCampaigns, setVisibleCampaigns] = useState<Record<string, boolean>>({});

    const { setRefreshFunction } = useChartContext();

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
            formatter: (value) => `$${value.toLocaleString()}`,
            yAxisFormatter: (value) => value >= 1000 ? `$${(value / 1000).toFixed(0)}K` : `$${value}`,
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

    // Process data for the chart when metric or campaigns change
    useEffect(() => {
        const fetchChartData = async () => {
            try {
                // Fetch data from API
                if (selectedCampaigns.length === 0) {
                    setChartData([]);
                    setSeriesData([]);
                    setAnnotations([]);
                    return;
                }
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

                const getId = (campaign: any) => getTargetId(campaign);
                const getName = (campaign: any) => getTargetName(campaign);

                // Gather all unique dates from all series
                const allDates = new Set<string>();
                response.series.forEach((campaign: any) => {
                    if (campaign.data && Array.isArray(campaign.data)) {
                        campaign.data.forEach((dataPoint: any) => {
                            if (dataPoint.date) {
                                allDates.add(dataPoint.date);
                            }
                        });
                    }
                });

                // Convert to sorted array
                const sortedDates = Array.from(allDates).sort();

                // Build newChartData in the requested format
                let newChartData = sortedDates.map((date) => {
                    const result: Record<string, any> = {
                        date: date,
                        formattedDate: format(new Date(date), "MMM dd"),
                    };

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

            const getId = (campaign: any) => getTargetId(campaign);
            const getName = (campaign: any) => getTargetName(campaign);

            // Gather all unique dates from all series
            const allDates = new Set<string>();
            response.series.forEach((campaign: any) => {
                if (campaign.data && Array.isArray(campaign.data)) {
                    campaign.data.forEach((dataPoint: any) => {
                        if (dataPoint.date) {
                            allDates.add(dataPoint.date);
                        }
                    });
                }
            });

            // Convert to sorted array
            const sortedDates = Array.from(allDates).sort();

            // Build newChartData in the requested format
            let newChartData = sortedDates.map((date) => {
                const result: Record<string, any> = {
                    date: date,
                    formattedDate: format(new Date(date), "MMM dd"),
                };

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
            toast.dismiss(loadingToast);
            toast.success("Chart data updated");

        } catch (error) {
            console.error("Error refreshing chart:", error);
            setChartData([]);
            toast.error("Failed to refresh chart data");
        }
    }, [selectedMetric, selectedCampaigns, filters]);

    // Register the refresh function
    useEffect(() => {
        console.log("Registering chart refresh function");
        setRefreshFunction(refreshFunction);

        // Optional: Clean up on unmount
        return () => {
            setRefreshFunction(async () => { });
        };
    }, [refreshFunction, setRefreshFunction]);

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
        // Colors optimized for both light and dark modes - higher contrast and saturation
        const colors = [
            "#6366f1", "#22c55e", "#eab308", "#ec4899", "#3b82f6",
            "#14b8a6", "#f97316", "#8b5cf6", "#06b6d4", "#ef4444"
        ];
        return colors[index % colors.length];
    };

    // Get the configuration of the current metric
    const currentMetric = metricConfigs[selectedMetric] || metricConfigs.impressions;

    // Custom formatter for tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="p-3 bg-white dark:bg-black border rounded shadow-lg max-w-md">
                    <p className="text-sm font-semibold mb-2 border-b pb-1">{label}</p>
                    {payload.map((entry: any, index: number) => {
                        // Ignore annotation helper fields in tooltip display but use their data
                        if (entry.dataKey.includes('_hasAnnotation') || entry.dataKey.includes('_annotations')) {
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

        // If this is not the actual data point (but an annotation helper field), don't render anything
        if (typeof dataKey !== "string" || dataKey.includes('_hasAnnotation') || dataKey.includes('_annotations')) {
            return null;
        }

        const campaign = seriesData.find((s: any) => getTargetId(s) === dataKey);
        const campaignName = campaign ? getTargetName(campaign) : dataKey;
        const tooltipKey = `${dataKey}_${payload.date}`;

        // If showing all dots or this point has an annotation, render a dot
        if (showAllDots || hasAnnotation) {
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
                            onClick={() => toggleTooltip(tooltipKey)}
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

            return (
                <circle
                    cx={cx}
                    cy={cy}
                    r={hasAnnotation ? 5 : 3}
                    fill={hasAnnotation ? "#fff" : stroke}
                    stroke={stroke}
                    strokeWidth={hasAnnotation ? 2 : 0}
                    onClick={hasAnnotation ? () => toggleTooltip(tooltipKey) : undefined}
                    style={hasAnnotation ? { cursor: 'pointer' } : undefined}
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

    // Calculate dynamic height based on number of visible campaigns
    // const getChartHeight = () => {
    //     const visibleCampaignsCount = Object.values(visibleCampaigns).filter(Boolean).length;
    //     // Base height is 320px, add 40px for each campaign after 3 campaigns
    //     const minHeight = 320;
    //     const heightPerExtraCampaign = 40;
    //     const extraHeight = Math.max(0, visibleCampaignsCount - 3) * heightPerExtraCampaign;
    //     return minHeight + extraHeight;
    // };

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

        const getId = (campaign: any) => getTargetId(campaign);

        // Process dates
        const allDates = new Set<string>();
        response.series.forEach((campaign: any) => {
            campaign.data?.forEach((dataPoint: any) => {
                if (dataPoint.date) {
                    allDates.add(dataPoint.date);
                }
            });
        });

        // Sort dates
        const sortedDates = Array.from(allDates).sort();

        // Build chart data
        const newChartData = sortedDates.map((date) => {
            const result: Record<string, any> = {
                date,
                formattedDate: format(new Date(date), "MMM dd"),
            };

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
                        </div>
                    </div>
                    {/* --- Campaign visibility toggles --- */}
                    {seriesData.length > 0 && (
                        <div className="flex flex-wrap gap-2 items-center mb-2">
                            {seriesData.map((campaign: any, idx: number) => {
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
                                        title={visibleCampaigns[targetId] ? "Hide" : "Show"}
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
                    className={cn(
                        "transition-all duration-300 ease-in-out",
                        "min-h-[320px] w-full" // minimum height
                    )}
                    style={{ height: `${getChartHeight()}px` }}
                >
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                onClick={() => !showAllDots && setSelectedTooltipKey(null)}
                            >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="formattedDate"
                                    tick={{ fontSize: 12 }}
                                />
                                <YAxis
                                    tickFormatter={(value) => currentMetric.yAxisFormatter(value)}
                                    width={60}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                {seriesData.map((campaign, index) => {
                                    // Only render lines for selected and visible campaigns
                                    if (
                                        (selectedCampaigns.length > 0 && !selectedCampaigns.includes(getTargetId(campaign))) ||
                                        !visibleCampaigns[getTargetId(campaign)]
                                    ) {
                                        return null;
                                    }

                                    const campaignColor = generateColor(index);

                                    return (
                                        <React.Fragment key={getTargetId(campaign)}>
                                            <Line
                                                type="monotone"
                                                dataKey={getTargetId(campaign)}
                                                name={getTargetName(campaign)}
                                                stroke={campaignColor}
                                                strokeWidth={2}
                                                dot={<CustomizedDot />}
                                                activeDot={{
                                                    r: 8,
                                                    stroke: campaignColor,
                                                    strokeWidth: 2,
                                                    fill: "white"
                                                }}
                                                isAnimationActive={false}
                                            />
                                            {/* Hidden lines to store annotation data */}
                                            <Line
                                                dataKey={`${getTargetId(campaign)}_hasAnnotation`}
                                                name={`${getTargetId(campaign)}_hasAnnotation`}
                                                stroke="none"
                                                dot={false}
                                                activeDot={false}
                                                isAnimationActive={false}
                                                legendType="none"
                                            />
                                            <Line
                                                dataKey={`${getTargetId(campaign)}_annotations`}
                                                name={`${getTargetId(campaign)}_annotations`}
                                                stroke="none"
                                                dot={false}
                                                activeDot={false}
                                                isAnimationActive={false}
                                                legendType="none"
                                            />
                                        </React.Fragment>
                                    );
                                })}
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center">
                                <p className="text-gray-500">
                                    No data available. Please select campaigns and metrics.
                                </p>
                        </div>
                    )}
                </div>

                {/* Optional: Add a resize handle for manual height adjustment */}
                <div className="relative w-full h-2 cursor-ns-resize group">
                    <div className="absolute inset-x-0 h-1 bg-gray-200 dark:bg-gray-700 group-hover:bg-gray-300 dark:group-hover:bg-gray-600 transition-colors" />
                </div>

                <AllAnnotationsList />
            </div>
        </div>
    );
};