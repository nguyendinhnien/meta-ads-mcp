import { TargetMetrics, CampaignMetrics, FakeMetrics, AdsetMetrics } from "./types-rule";

export const calculateDerivedMetrics = (metrics: TargetMetrics) => {
    const {
        spend,
        clicks,
        installs,
        impressions,
        reach,
        frequency
    } = metrics;

    // Calculate CPC (Cost per Click)
    const cpc = clicks > 0 ? Number((spend / clicks).toFixed(2)) : 0;

    // Calculate CPM (Cost per 1000 Impressions)
    const cpm = impressions > 0 ? Number(((spend / impressions) * 1000).toFixed(2)) : 0;

    // Calculate CTR (Click-Through Rate)
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;

    // Calculate CPI (Cost per Install)
    const cpi = installs > 0 ? Number((spend / installs).toFixed(2)) : 0;

    return {
        ...metrics,
        cpc,
        cpm,
        ctr,
        cpi
    };
};

export const generateRandomTargetMetrics = (date: string = new Date(Date.now() - 86400 * 1000).toISOString().split('T')[0]): TargetMetrics => {
    // Generate random base metrics
    const impressions = Math.floor(Math.random() * 100000) + 1000; // 1,000 to 100,000
    const clicks = Math.floor(Math.random() * impressions * 0.1); // 0-10% of impressions
    const installs = Math.floor(Math.random() * clicks * 0.3); // 0-30% of clicks
    const reach = Math.floor(Math.random() * impressions * 1.2); // 0-120% of impressions
    const frequency = Number((Math.random() * 5 + 1).toFixed(2)); // 1-6
    const spend = Number((Math.random() * 1000 + 100).toFixed(2)); // $100-$1,100

    const metrics: TargetMetrics = {
        impressions,
        clicks,
        installs,
        reach,
        frequency,
        spend,
        date,
        cpc: 0,
        cpm: 0,
        ctr: 0,
        cpi: 0
    };

    // Calculate derived metrics
    return calculateDerivedMetrics(metrics);
};

export const generateRandomCoreMetricValues = () => {
    const impressions = Math.floor(Math.random() * 100000) + 1000; // 1,000 to 100,000
    const clicks = Math.floor(Math.random() * impressions * 0.1); // 0-10% of impressions
    const mobile_app_install = Math.floor(Math.random() * clicks * 0.3); // 0-30% of clicks
    const reach = Math.floor(Math.random() * impressions * 1.2); // 0-120% of impressions
    const frequency = Number((Math.random() * 5 + 1).toFixed(2)); // 1-6
    const spend = Number((Math.random() * 1000 + 100).toFixed(2)); // $100-$1,100

    return {
        impressions,
        clicks,
        mobile_app_install,
        reach,
        frequency,
        spend,
    };
};

export function campaignMetricsToFakeMetrics(metrics: CampaignMetrics | AdsetMetrics): FakeMetrics {
    return {
      cpc: metrics.cpc,
      cpm: metrics.cpm,
      impressions: metrics.impressions,
      reach: metrics.reach,
      spend: metrics.spend,
      frequency: metrics.frequency,
      mobile_app_install: metrics.mobile_app_install,
      clicks: metrics.clicks,
      ctr: metrics.ctr,
    };
  }