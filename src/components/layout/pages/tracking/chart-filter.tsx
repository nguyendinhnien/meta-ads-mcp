"use client"

import "recharts"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useState, useEffect } from "react"
import { AlertCircleIcon, InfoIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import React from "react";

// Define a default date for fallback
const defaultFromDate = new Date();
import { CampaignMultiSelect } from "../asset-library/campaign-multi-selector";
import { format } from "date-fns";
import { useFilterTrackingContext } from "./FilterContextTracking";
import { getTrackingChartApi } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "@/components/ui/select";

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
    campaign_id: string;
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

    // Reset selected tooltip when toggling showAllDots or changing metrics/campaigns
    useEffect(() => {
        setSelectedTooltipKey(null);
    }, [showAllDots, selectedMetric, selectedCampaigns, filters]);

    // Sync visibleCampaigns with seriesData
    useEffect(() => {
        const ids = seriesData.map((c: any) => c.campaign_id);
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

    const fetchData = async () => {
        try {
            const fromDate = filters.date?.from ? format(filters.date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = filters.date?.to ? format(filters.date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

            console.log("Fetching data from API with filters:", fromDate, toDate, selectedMetric, selectedCampaigns, JSON.stringify(filters));

            const response = await getTrackingChartApi({
                startDate: fromDate,
                endDate: toDate,
                metrics: selectedMetric, // Use selected metric
                campaignIds: selectedCampaigns.length > 0 ? selectedCampaigns.join(",") : undefined,
                granularity: "daily", // todo update later
                app: filters.gameId === "" ? undefined : filters.gameId, // Use selected game
                platform: filters.platform === "all" ? undefined : filters.platform,
                country: filters.country === "all" ? undefined : filters.country,
                deliveryStatus: filters.status === "all" ? undefined : filters.status,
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

                // Get all unique dates from all campaigns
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

                console.log("All unique dates found:", response);

                // Convert to array and sort dates
                const sortedDates = Array.from(allDates).sort();

                // Process the response to create chart data with proper object references
                var newChartData = sortedDates.map((date) => {
                    // Create a new object for each data point
                    const result: Record<string, any> = {
                        date: date,
                        formattedDate: format(new Date(date), "MMM dd"), // Format date for X axis
                    };

                    // Loop through all campaigns to get data
                    response.series.forEach((campaign: any) => {
                        if (campaign && campaign.campaign_id) {
                            // Find data point for this date
                            const dataPoint = campaign.data?.find((d: any) => d.date === date);
                            // Store the campaign data by ID with default value of 0
                            result[campaign.campaign_id] = dataPoint && typeof dataPoint[selectedMetric] === 'number'
                                ? dataPoint[selectedMetric]
                                : 0;

                            // Add annotations marker for this campaign and date
                            if (response.annotations && Array.isArray(response.annotations)) {
                                const dateAnnotations = response.annotations.filter((anno: Annotation) => {
                                    // Extract date part from annotation date (ignoring time)
                                    const annoDate = anno.date.split(' ')[0];
                                    return anno.campaign_id === campaign.campaign_id && annoDate === date;
                                });

                                if (dateAnnotations && dateAnnotations.length > 0) {
                                    // Add annotation flag and data to this data point
                                    result[`${campaign.campaign_id}_hasAnnotation`] = true;
                                    result[`${campaign.campaign_id}_annotations`] = dateAnnotations;
                                }
                            }
                        }
                    });

                    return result;
                });

                // FAKE DATA: ...inside fetchChartData, replace the FAKE DATA section with this robust version:
                if (newChartData.length === 0) {
                    const fakeLength = Math.floor(Math.random() * 6) + 5; // 5 to 10
                    const today = new Date();

                    // Use selectedCampaigns for fake campaign IDs, fallback to at least one fake if none selected
                    const fakeCampaignIds = selectedCampaigns.length > 0
                        ? selectedCampaigns
                        : ["demo-campaign-1"];

                    // Prepare metric key for the selected metric
                    const metricKey = selectedMetric;

                    newChartData = Array.from({ length: fakeLength }).map((_, i) => {
                        const fakeDate = new Date(today);
                        fakeDate.setDate(today.getDate() - (fakeLength - 1 - i));
                        const formattedDate = format(fakeDate, "yyyy-MM-dd");
                        const obj: Record<string, any> = {
                            date: formattedDate,
                            formattedDate: format(fakeDate, "MMM dd"),
                        };
                        fakeCampaignIds.forEach((cid, idx) => {
                            // Generate a random value for the selected metric
                            let value = 0;
                            switch (metricKey) {
                                case "impressions":
                                case "clicks":
                                case "installs":
                                    value = Math.floor(Math.random() * 1000 + 100 * idx);
                                    break;
                                case "spend":
                                case "cpm":
                                case "cpc":
                                case "cpi":
                                case "cti":
                                    value = Number((Math.random() * 10 + 1 + idx).toFixed(2));
                                    break;
                                case "ctr":
                                    value = Number((Math.random() * 10 + 1).toFixed(2));
                                    break;
                                default:
                                    value = Math.floor(Math.random() * 100 + 10 * idx);
                            }
                            obj[cid] = value;
                        });
                        return obj;
                    });

                    // Optionally, also fake seriesData so annotation and legend work
                    setSeriesData(
                        fakeCampaignIds.map((cid, idx) => ({
                            campaign_id: cid,
                            campaign_name: `Fake Campaign ${idx + 1}`,
                            data: newChartData.map(d => ({
                                date: d.date,
                                [metricKey]: d[cid],
                            })),
                        }))
                    );
                }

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

                        // Find campaign name from series data
                        const campaign = seriesData.find((s: any) => s.campaign_id === entry.dataKey);
                        const campaignName = campaign ? campaign.campaign_name : entry.dataKey;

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
        if (dataKey.includes('_hasAnnotation') || dataKey.includes('_annotations')) {
            return null;
        }

        const campaign = seriesData.find((s: any) => s.campaign_id === dataKey);
        const campaignName = campaign ? campaign.campaign_name : dataKey;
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
            ? annotations.filter(anno => selectedCampaigns.includes(anno.campaign_id))
            : annotations;

        if (filteredAnnotations.length === 0) return null;

        const groupedAnnotations: Record<string, Annotation[]> = {};
        filteredAnnotations.forEach(anno => {
            if (!groupedAnnotations[anno.campaign_id]) {
                groupedAnnotations[anno.campaign_id] = [];
            }
            groupedAnnotations[anno.campaign_id].push(anno);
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

                        const campaign = seriesData.find(s => s.campaign_id === campaignId);
                        if (!campaign) return null;

                        return (
                            <div key={campaignId} className="pb-3 last:pb-0 border-b last:border-b-0">
                                <h4 className="text-sm font-semibold mb-2">{campaign.campaign_name}</h4>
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

    return (
        <div className="bg-muted/30 mx-4 mb-4 flex flex-col gap-4 rounded-xl">
            <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                <div className="flex flex-col gap-4 mb-4">
                    <div className="flex flex-row gap-4">
                        <div className="flex flex-col min-w-[120px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                                Metric
                            </label>
                            <Select value={selectedMetric} onValueChange={setSelectedMetric}>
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

                        <div className="flex flex-col min-w-[250px] md:max-w-[400px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                                Campaigns
                            </label>
                            <CampaignMultiSelect
                                workspaceCode={workspaceCode}
                                adAccountId={adAccountId}
                                selectedCampaigns={selectedCampaigns}
                                onSelectionChange={setSelectedCampaigns}
                                placeholder="Choose campaigns..."
                                maxSelections={3}
                            />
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
                            {seriesData.map((campaign: any, idx: number) => (
                                <button
                                    key={campaign.campaign_id}
                                    type="button"
                                    className={`flex items-center px-2 py-1 rounded border text-xs font-medium transition
                                        ${visibleCampaigns[campaign.campaign_id]
                                            ? "bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-900/20"
                                            : "bg-gray-100 border-gray-300 text-gray-400 dark:bg-gray-800/40"
                                        }`}
                                    onClick={() =>
                                        setVisibleCampaigns((prev) => ({
                                            ...prev,
                                            [campaign.campaign_id]: !prev[campaign.campaign_id],
                                        }))
                                    }
                                    aria-pressed={visibleCampaigns[campaign.campaign_id]}
                                    title={visibleCampaigns[campaign.campaign_id] ? "Hide" : "Show"}
                                >
                                    {visibleCampaigns[campaign.campaign_id] ? (
                                        <EyeIcon className="w-4 h-4 mr-1" />
                                    ) : (
                                        <EyeOffIcon className="w-4 h-4 mr-1" />
                                    )}
                                    <span className="truncate max-w-[120px]">{campaign.campaign_name || campaign.campaign_id}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="h-80">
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
                                        (selectedCampaigns.length > 0 && !selectedCampaigns.includes(campaign.campaign_id)) ||
                                        !visibleCampaigns[campaign.campaign_id]
                                    ) {
                                        return null;
                                    }

                                    const campaignColor = generateColor(index);

                                    return (
                                        <React.Fragment key={campaign.campaign_id}>
                                            <Line
                                                type="monotone"
                                                dataKey={campaign.campaign_id}
                                                name={campaign.campaign_name || `Campaign ${index + 1}`}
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
                                                dataKey={`${campaign.campaign_id}_hasAnnotation`}
                                                name={`${campaign.campaign_id}_hasAnnotation`}
                                                stroke="none"
                                                dot={false}
                                                activeDot={false}
                                                isAnimationActive={false}
                                                legendType="none"
                                            />
                                            <Line
                                                dataKey={`${campaign.campaign_id}_annotations`}
                                                name={`${campaign.campaign_id}_annotations`}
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
                            <p className="text-gray-500">No data available. Please select campaigns and metrics.</p>
                        </div>
                    )}
                </div>

                <AllAnnotationsList />
            </div>
        </div>
    );
};