import {
  AdMetrics,
  AdsetMetrics,
  CampaignMetrics,
  FakeMetrics,
  GameMetrics,
  RuleAction,
  TargetMetrics,
} from "./types-rule";
import { formatCurrency } from "./utils";

export const calculateDerivedMetrics = (metrics: TargetMetrics) => {
  const { spend, clicks, installs, impressions, reach, frequency } = metrics;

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
    cpi,
  };
};

export const generateRandomTargetMetrics = (
  date: string = new Date(Date.now() - 86400 * 1000).toISOString().split("T")[0],
): TargetMetrics => {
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
    cpi: 0,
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

export function campaignMetricsToFakeMetrics(
  metrics: CampaignMetrics | AdsetMetrics | AdMetrics,
): FakeMetrics {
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

export function randomGameMetrics(): GameMetrics {
  return {
    Rev0: Math.floor(Math.random() * 1000000),
    Rev1: Math.floor(Math.random() * 1000000),
    Rev3: Math.floor(Math.random() * 1000000),
    Rev7: Math.floor(Math.random() * 1000000),
    Rev15: Math.floor(Math.random() * 1000000),
    Rev30: Math.floor(Math.random() * 1000000),
    ROAS0: Math.floor(Math.random() * 100),
    ROAS1: Math.floor(Math.random() * 100),
    ROAS3: Math.floor(Math.random() * 100),
    ROAS7: Math.floor(Math.random() * 100),
    ROAS15: Math.floor(Math.random() * 100),
    ROAS30: Math.floor(Math.random() * 100),
    CV0: Math.floor(Math.random() * 10),
    CV1: Math.floor(Math.random() * 10),
    CV3: Math.floor(Math.random() * 10),
    CV7: Math.floor(Math.random() * 10),
    CV15: Math.floor(Math.random() * 10),
    CV30: Math.floor(Math.random() * 10),
    RR1: Math.floor(Math.random() * 100),
    RR3: Math.floor(Math.random() * 100),
    RR7: Math.floor(Math.random() * 100),
    RR15: Math.floor(Math.random() * 100),
    RR30: Math.floor(Math.random() * 100),
    report_date: new Date().toISOString().split("T")[0],
    app_name: "",
    platform: "iOS",
    ip2_country_code: "US",
  };
}

export const convertTimeToGMT7 = (date: string | Date) => {
  const time = typeof date === "string" ? new Date(date) : date;
  const timeInBangkok = new Date(time.getTime() + 7 * 60 * 60 * 1000); // Add 7 hours
  return timeInBangkok;
};

export function formatCurrencyDollar(
  amount: number | null | undefined,
  showDecimal: boolean = true,
  locale: string = "en-US",
  currency: string = "USD",
): string {
  if (amount === null || amount === undefined || isNaN(amount)) return "";
  return formatCurrency(amount * 100, showDecimal, locale, currency);
}

export function formatRuleAction(action: RuleAction): string {
  switch (action.type) {
    case "pause":
      return "Pause Target";

    case "start":
      return "Start Target";

    case "increase_budget":
    case "decrease_budget":
    case "set_budget":
    case "rebalance_budget":
      const params = action.params;
      const actionText = (
        action.type === "rebalance_budget" ? "Switch Budget" : action.type
      ).replace(/_/g, " ");
      let valueText = "";

      const rawValue = params?.value;
      const value = Number(rawValue);

      if (isNaN(value)) {
        valueText = String(rawValue) ?? "";
      } else {
        if (action.type === "set_budget") {
          valueText = formatCurrencyDollar(value);
        } else {
          const method = params?.method;
          if (method === "shift") {
            valueText = "Shift";
          } else if (method === "percentage") {
            valueText = `${value}%`;
          } else {
            console.log("value", value);
            valueText = formatCurrencyDollar(value);
          }
        }
      }
      const sign =
        action.type === "increase_budget" ? "+" : action.type === "decrease_budget" ? "-" : "";
      return `${actionText}: ${sign}${valueText}`;
    default:
      return `${action.type}`;
  }
}
