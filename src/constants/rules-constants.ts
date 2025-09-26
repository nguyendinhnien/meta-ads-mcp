export const SelectCampaignConst = {
    platforms: ["android", "ios"],
    campaignType: ["campaign", "adset", "ad"],
    countries: ["us", "vn", "mm", "th", "ph", "id"],
    statusAds: [
        {value: "*", label: "All"},
        {value: "PAUSED", label: "PAUSED"},
        {value: "ACTIVE", label: "ACTIVE"},
        // {value: "CAMPAIGN_ACTIVE", label: "CAMPAIGN ACTIVE"}
    ]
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
        { value: "avg", label: "Average" },
        { value: "total", label: "Total" },
    ],
    metrics: [
        {
            label: "Product",
            options: [
                { value: "rev0", label: "Revenue 0", disabled: false },
                { value: "rev1", label: "Revenue 1", disabled: false },
                { value: "rev3", label: "Revenue 3", disabled: false },
                { value: "rev7", label: "Revenue 7", disabled: false },
                { value: "rev15", label: "Revenue 15", disabled: false },
                { value: "rev30", label: "Revenue 30", disabled: false },
                { value: "roas0", label: "ROAS 0", disabled: false },
                { value: "roas1", label: "ROAS 1", disabled: false },
                { value: "roas3", label: "ROAS 3", disabled: false },
                { value: "roas7", label: "ROAS 7", disabled: false },
                { value: "roas15", label: "ROAS 15", disabled: false },
                { value: "roas30", label: "ROAS 30", disabled: false },
                { value: "cv0", label: "CV 0", disabled: false },
                { value: "cv1", label: "CV 1", disabled: false },
                { value: "cv3", label: "CV 3", disabled: false },
                { value: "cv7", label: "CV 7", disabled: false },
                { value: "cv15", label: "CV 15", disabled: false },
                { value: "cv30", label: "CV 30", disabled: false },
                { value: "rr1", label: "RR 1", disabled: false },
                { value: "rr3", label: "RR 3", disabled: false },
                { value: "rr7", label: "RR 7", disabled: false },
                { value: "rr15", label: "RR 15", disabled: false },
                { value: "rr30", label: "RR 30", disabled: false },
            ]
        },
        {
            label: "Platform",
            options: [
                { value: "cpc", label: "Cost per Click (CPC)", disabled: false },
                { value: "cpi", label: "Cost per Install (CPI)", disabled: false },
                { value: "cpm", label: "Cost per Thousand Impressions (CPM)", disabled: false },
                { value: "ctr", label: "Click-Through Rate (CTR)", disabled: false },
                { value: "cti", label: "Click-Through to Install Rate (CTI)", disabled: false },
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
        { value: "ad", label: "Ad", disabled: false },
    ],
    actionType: [
        {
            label: "General",
            options: [
                { value: "pause", label: "Pause", allowedTargetTypes: ["campaign", "adset", "ad"] },
                { value: "start", label: "Start", disabled: true, allowedTargetTypes: ["campaign", "adset"] },
                { value: "delete", label: "Delete", disabled: true, allowedTargetTypes: ["campaign", "adset"] },
                { value: "duplicate", label: "Duplicate", disabled: true, allowedTargetTypes: ["campaign", "adset"] },
            ]
        },
        {
            label: "Budget",
            options: [
                { value: "increase_budget", label: "Increase Budget", allowedTargetTypes: ["campaign", "adset"] },
                { value: "decrease_budget", label: "Decrease Budget", allowedTargetTypes: ["campaign", "adset"] },
                { value: "set_budget", label: "Set Budget", allowedTargetTypes: ["campaign", "adset"] },
                { value: "rebalance_budget", label: "Rebalance Budget", allowedTargetTypes: ["campaign", "adset"] },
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
        { value: "*", label: "All" },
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
    ],
    ruleFormat: [
        { value: "standard", label: "Standard" },
        { value: "switch_budget", label: "Switch Budget" },
    ],

}