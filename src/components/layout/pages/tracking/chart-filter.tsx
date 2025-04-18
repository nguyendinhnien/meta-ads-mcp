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

    const [selectedMetric, setSelectedMetric] = useState("impressions");
    const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
    const [chartData, setChartData] = useState<any[]>([]);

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

            const response = await getTrackingChartApi({
                startDate: fromDate,
                endDate: toDate,
                metrics: selectedMetric,
                campaignNames: selectedCampaigns.length > 0 ? selectedCampaigns.join(",") : "",
                granularity: "daily", // todo update later
                app: filters.gameIdSelected,
                platform: filters.platform,
                country: filters.country,
                deliveryStatus: filters.status
            });

            return response
        } catch (error) {
            console.error("Error fetching campaigns data:", error);
        }
    };

    // Sample data based on expected response format
    // Removed sample data as we are now using data fetched from the API

    // Process data for the chart when metric or campaigns change
    useEffect(() => {
        // return;
        const fetchChartData = async () => {
            try {
                // Fetch data from API
                const response = await fetchData() as any;

                // Check if response.series and response.annotations are valid
                if (!response.series || response.series.length === 0) {
                    console.warn("No series data available in the response.");
                    setChartData([]);
                    return;
                    return;
                }

                // Process the response to create chart data
                const newChartData = response.series[0].data.map((item: any) => {
                    const result: Record<string, any> = {
                        date: item.date,
                        formattedDate: format(new Date(item.date), "MMM dd"), // Format date for X axis
                    };

                    // Loop through all selected campaigns to get data
                    response.series.forEach((campaign: any) => {
                        if (selectedCampaigns.includes(campaign.campaign_id)) {
                            const dataPoint = campaign.data.find((d: any) => d.date === item.date);
                            result[campaign.campaign_id] = dataPoint && dataPoint[selectedMetric as keyof typeof dataPoint]
                                ? dataPoint[selectedMetric as keyof typeof dataPoint]
                                : 0;
                        }
                    });

                    // Add annotation information
                    result.hasAnnotation = response.annotations.some(
                        (anno: any) => anno.date === item.date && selectedCampaigns.includes(anno.campaign_id)
                    );

                    return result;
                });

                setChartData(newChartData);
            } catch (error) {
                console.error("Error fetching chart data:", error);
            }
        };

        fetchChartData();
    }, [selectedMetric, selectedCampaigns]);

    // Create a color map for campaigns
    const campaignColors: { [key: string]: string } = {
        campaign1: "#8884d8",
        campaign2: "#82ca9d",
        campaign3: "#ffc658",
    };

    // Get the configuration of the current metric
    const currentMetric = metricConfigs[selectedMetric];

    // Custom formatter for tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            const dateObj = new Date(label);
            return (
                <div className="p-2 bg-white border rounded shadow-md">
                    <p className="text-sm font-medium">{format(dateObj, "MMM dd, yyyy")}</p>
                    {payload.map((entry: any, index: number) => {
                        // Find campaign name from campaign id
                        const campaign = chartData.find((s: any) => s.campaign_id === entry.dataKey);
                        const campaignName = campaign ? campaign.campaign_name : entry.dataKey;

                        return (
                            <div key={`item-${index}`} className="flex items-center mt-1">
                                <div
                                    className="w-3 h-3 rounded-full mr-2"
                                    style={{ backgroundColor: entry.color }}
                                />
                                <span className="text-xs font-medium">{campaignName}:</span>
                                <span className="text-xs ml-1">
                                    {currentMetric.formatter(entry.value)}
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
        <div className="p-4 bg-white rounded-lg shadow">
            <div className="flex flex-col gap-4 mb-4">
                <div className="flex flex-row gap-4">
                    <div className="w-1/3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Metric
                        </label>
                        <select
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                            value={selectedMetric}
                            onChange={(e) => setSelectedMetric(e.target.value)}
                        >
                            <option value="impressions">Impressions</option>
                            <option value="clicks">Clicks</option>
                            <option value="ctr">CTR</option>
                            <option value="spend">Spend</option>
                            <option value="cpm">CPM</option>
                            <option value="cpc">CPC</option>
                            <option value="installs">Installs</option>
                            <option value="CPI">CPI</option>
                        </select>
                    </div>

                    <div className="w-2/3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Campaigns
                        </label>
                        <CampaignMultiSelect
                            workspaceCode={workspaceCode}
                            adAccountId={adAccountId}
                            selectedCampaigns={selectedCampaigns}
                            onSelectionChange={setSelectedCampaigns}
                            placeholder="Choose campaigns..."
                        />
                    </div>
                </div>
            </div>

            <div className="h-80">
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
                            domain={currentMetric.domain}
                            tickFormatter={(value) => currentMetric.yAxisFormatter(value)}
                            width={60}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {selectedCampaigns.map(campaignId => {
                            const campaign = chartData.find(s => s.campaign_id === campaignId);
                            if (!campaign) return null;

                            return (
                                <Line
                                    key={campaignId}
                                    type="monotone"
                                    dataKey={campaignId}
                                    name={campaign.campaign_name}
                                    stroke={campaignColors[campaignId]}
                                    strokeWidth={2}
                                    dot={(props) => {
                                        const { payload, cx, cy } = props;
                                        const hasAnnotation = chartData.some(
                                            dataPoint => dataPoint.date === payload.date && dataPoint.hasAnnotation && dataPoint[campaignId] !== undefined
                                        );

                                        return hasAnnotation ? (
                                            <circle cx={cx} cy={cy} r={6} fill={campaignColors[campaignId]} />
                                        ) : (
                                            <circle cx={cx} cy={cy} r={3} fill={campaignColors[campaignId]} />
                                        );
                                    }}
                                    activeDot={{ r: 8 }}
                                />
                            );
                        })}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}