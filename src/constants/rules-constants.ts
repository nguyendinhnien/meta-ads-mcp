export const SelectCampaignConst = {
    platforms: ["facebook", "instagram", "twitter", "google", "tiktok", "youtube"],
    campaignType: ["campaign", "adset", "ad"],
    countries: ["us", "vn", "mm", "th", "ph", "id"]
}

export const CreateRuleConst = {
    windowDays: [
        { value: 1, label: "1 day" },
        { value: 3, label: "3 days" },
        { value: 7, label: "7 days" },
        { value: 15, label: "15 days" },
        { value: 30, label: "30 days" },
        { value: 60, label: "60 days" },
    ],
    aggregation: [
        { value: "sum", label: "Sum" },
        { value: "avg", label: "Average" },
    ],
    metrics: [
        {
            label: "Product",
            options: [
                { value: "roas", label: "ROAS", disabled: true },
                { value: "rr", label: "RR", disabled: true },
                { value: "cv", label: "CV", disabled: true },
            ]
        },
        {
            label: "Platform",
            options: [
                { value: "cpc", label: "Cost per Click", disabled: false },
                { value: "cpi", label: "Cost per Install (CPI)", disabled: false },
                { value: "cpm", label: "Cost per Thousand Impressions", disabled: false },
                { value: "ctr", label: "Click-Through Rate", disabled: false },
                { value: "spend", label: "Ad Spend", disabled: false },
                { value: "clicks", label: "Clicks", disabled: false },
                { value: "installs", label: "Installs", disabled: false },
                { value: "impressions", label: "Impressions", disabled: false },
            ]
        },
        {
            label: "Budget",
            options: [
                { value: "total_budget", label: "Total Budget", disabled: true },
            ]
        }
    ],
    operators: [
        {
            label: "Basic Comparison",
            options: [
                { value: ">", label: "Greater than (>)", disabled: false },
                { value: "<", label: "Less than (<)", disabled: false },
                { value: ">=", label: "Greater than or equal (>=)", disabled: false },
                { value: "<=", label: "Less than or equal (<=)", disabled: false },
                { value: "==", label: "Equal (==)", disabled: false },
                { value: "!=", label: "Not equal (!=)", disabled: false },
            ]
        },
        {
            label: "Average Comparison",
            options: [
                { value: "%_avg_above", label: "% Above Average", disabled: false },
                { value: "%_avg_below", label: "% Below Average", disabled: false },
            ]
        },
        {
            label: "Total Comparison",
            options: [
                { value: "%_total_above", label: "% Above Total", disabled: false },
                { value: "%_total_below", label: "% Below Total", disabled: false },
            ]
        },
        {
            label: "Ranking Comparison",
            options: [
                { value: "top_%", label: "Top %", disabled: false },
                { value: "bottom_%", label: "Bottom %", disabled: false },
                { value: "top_abs", label: "Top # (Absolute)", disabled: false },
                { value: "bottom_abs", label: "Bottom # (Absolute)", disabled: false },
            ]
        }
    ],
    typeTarget: [
        { value: "campaign", label: "Campaign" },
        { value: "adset", label: "Ad Set" },
        { value: "ad", label: "Ad" }
    ],
    actionType: [
        {
            label: "General",
            options: [
                { value: "pause", label: "Pause" },
                { value: "start", label: "Start" },
                { value: "delete", label: "Delete", disabled: true },
                { value: "duplicate", label: "Duplicate", disabled: true },
            ]
        },
        {
            label: "Budget",
            options: [
                { value: "increase_budget", label: "Increase Budget" },
                { value: "decrease_budget", label: "Decrease Budget" },
                { value: "set_budget", label: "Set Budget" },
            ]
        }
    ],
    executeType: [
        { value: "ALERT_ONLY", label: "Only alert" },
        { value: "EXECUTE", label: "Immediate execute" },
        { value: "EXECUTE_AND_ALERT", label: "Immediate execute and alert" },
        { value: "APPROVAL", label: "Required approval" },
    ],
    campaignFilterMode: [
        { value: "MANUAL", label: "Manual" },
        { value: "FILTER", label: "Filter" },
    ],
    platformsDevice: [
        { value: "IOS", label: "iOS" },
        { value: "AND", label: "Android" }
    ],
    daysOfWeek: [
        { value: "0", label: "Monday" },
        { value: "1", label: "Tuesday" },
        { value: "2", label: "Wednesday" },
        { value: "3", label: "Thursday" },
        { value: "4", label: "Friday" },
        { value: "5", label: "Saturday" },
        { value: "6", label: "Sunday" },
    ],
    typeSchedule: [
        { value: "DEFAULT", label: "Default" },
        { value: "CUSTOM", label: "Custom" },
    ]
}