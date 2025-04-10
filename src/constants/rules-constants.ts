export const SelectCampaignConst = {
    platforms: ["facebook", "instagram", "twitter", "google", "tiktok", "youtube"],
    campaignType: ["campaign", "adset", "ad"],
    countries: ["us", "vn", "mm", "th", "ph", "id"]
}

export const CreateRuleConst = {
    metrics : [
        { value: "cpi", label: "Cost per Install (CPI)" },
        { value: "cpa", label: "Cost per Action (CPA)" },
        { value: "roas", label: "Return on Ad Spend (ROAS)" },
        { value: "spend", label: "Ad Spend" },
//     { "value": "Cpc", "label": "Cost per Click" },
//     { "value": "Cpm", "label": "Cost per Thousand Impressions" },
//     { "value": "Impressions", "label": "Total Impressions" },
//     { "value": "Reach", "label": "Unique Users Reached" },
//     { "value": "Spend", "label": "Total Amount Spent" },
//     { "value": "Frequency", "label": "Average Impressions per User" },
//     { "value": "Objective", "label": "Campaign Objective" },
//     { "value": "MobileAppInstall", "label": "App Installs" },
//     { "value": "MobileAppInstall1dClick", "label": "App Installs (1-Day Click)" },
//     { "value": "OutboundClick", "label": "Outbound Clicks" },
//     { "value": "Ctr", "label": "Click-Through Rate" }
    ],
    operators: [
        { value: ">", label: "Greater than" },
        { value: "<", label: "Less than" },
        { value: ">=", label: "Greater than or equal to" },
        { value: "<=", label: "Less than or equal to" },
        { value: "=", label: "Equal to" }
    ],
    typeTarget: [
        { value: "campaign", label: "Campaign" },
        { value: "adset", label: "Ad Set" },
        { value: "ad", label: "Ad" }
    ],
    actionType: [
        { value: "budget_update", label: "Budget Update" },
        { value: "status_budget", label: "On/Off Budget" },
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
}