export type ReportResponse = {
  // Unique identifier
  report_month: string;
  portal: string;
  platform: string;
  version: string;
  // Extract from portal
  country: string;
  game_group: string;
  // Editable fields
  gross_rev: number;
  net_rev: number;
  fb_app_install: number;
  fb_boost_post: number;
  google: number;
  apple: number;
  avow: number;
  apploving: number;
  // Calculated fields
  total_mkt: number;
  pct_diff_last_month?: number;
  mkt_net_rev_ratio?: number;
  profit: number;
  // Status
  status: "pending" | "approved";
};

export type ReportIdentifier = {
  portal: string;
  platform: string;
  report_month: string;
  version: string;
};

export type BudgetMetadata = {
  countries: string[];
  game_groups: string[];
  portals: string[];
  platforms: Array<{
    key: string;
    display_name: string;
  }>;
};

export type CreateOrUpdateReportRequest = {
  portal: string;
  platform: string;
  report_month: string; // Format: YYYY-MM
  gross_rev: number;
  net_rev: number;
  fb_app_install: number;
  fb_boost_post: number;
  google: number;
  apple: number;
  avow: number;
  apploving: number;
};

export type RequestApproveChanges = {
  is_approved: boolean;
  changes: ReportIdentifier[];
};

export type FilterState = {
  groupBy: string;
  country: string;
  gameGroup: string;
  portal: string;
  platform: string;
  month: string;
  version: string;
};
