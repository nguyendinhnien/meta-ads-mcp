"use client"

import "recharts"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useState, useEffect } from "react"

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
                if (selectedCampaigns.length === 0) { return; }
                const response = await fetchData();

                // Check if response is valid
                if (!response || !response.series || response.series.length === 0) {
                    console.warn("No series data available in the response.");
                    setChartData([]);
                    setSeriesData([]);
                    return;
                }

                // Save the series data for reference in other components
                setSeriesData(response.series);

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

                // Convert to array and sort dates
                const sortedDates = Array.from(allDates).sort();

                // Process the response to create chart data with proper object references
                const newChartData = sortedDates.map((date) => {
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
                        }
                    });

                    return result;
                });

                console.log("Processed chart data:", newChartData.slice(0, 2));
                // Force a new array reference to trigger re-render
                setChartData([...newChartData]);
            } catch (error) {
                console.error("Error fetching chart data:", error);
                setChartData([]);
            }
        };

        fetchChartData();
    }, [selectedMetric, selectedCampaigns, filters]);

    // Create a color map for campaigns
    const generateColor = (index: number) => {
        const colors = [
            "#8884d8", "#82ca9d", "#ffc658", "#ff7300", "#0088fe",
            "#00c49f", "#ffbb28", "#ff8042", "#a4de6c", "#d0ed57"
        ];
        return colors[index % colors.length];
    };

    // Get the configuration of the current metric
    const currentMetric = metricConfigs[selectedMetric] || metricConfigs.impressions;

    // Custom formatter for tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="p-2 bg-white border rounded shadow-md">
                    <p className="text-sm font-medium">{label}</p>
                    {payload.map((entry: any, index: number) => {
                        // Find campaign name from series data
                        const campaign = seriesData.find((s: any) => s.campaign_id === entry.dataKey);
                        const campaignName = campaign ? campaign.campaign_name : entry.dataKey;

                        return (
                            <div key={`item-${index}`} className="flex items-center mt-1">
                                <div
                                    className="w-3 h-3 rounded-full mr-2"
                                    style={{ backgroundColor: entry.color }}
                                />
                                <span className="text-xs font-medium">{campaignName}:</span>
                                <span className="text-xs ml-1">
                                    {typeof entry.value === 'number' ? currentMetric.formatter(entry.value) : 'N/A'}
                                </span>
                            </div>
                        );
                    })}
                </div>
            );
        }
        return null;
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
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col min-w-[150px] md:max-w-[400px]">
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
                            <label htmlFor="showAllDots" className="flex items-center text-sm font-medium text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    id="showAllDots"
                                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    checked={showAllDots}
                                    onChange={(e) => setShowAllDots(e.target.checked)}
                                />
                                <span className="ml-2 text-gray-700 dark:text-gray-200">Show all changes</span>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="h-80">
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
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
                                    // Only render lines for selected campaigns or all if none selected
                                    if (selectedCampaigns.length > 0 && !selectedCampaigns.includes(campaign.campaign_id)) {
                                        return null;
                                    }

                                    return (
                                        <Line
                                            key={campaign.campaign_id}
                                            type="monotone"
                                            dataKey={campaign.campaign_id}
                                            name={campaign.campaign_name || `Campaign ${index + 1}`}
                                            stroke={generateColor(index)}
                                            strokeWidth={2}
                                            dot={showAllDots ? { r: 4 } : false}
                                            activeDot={{ r: 8 }}
                                            isAnimationActive={true}
                                        />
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
            </div>
        </div>
    )
}