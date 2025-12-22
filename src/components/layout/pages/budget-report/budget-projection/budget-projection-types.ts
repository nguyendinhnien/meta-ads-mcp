export type ReportResponse = {
  // Unique identifier
  report_month: string;
  portal: string;
  platform: string;
  version: string;
  // Extract from portal
  country: string;
  game_group: string;
  // Rev fields
  gross_rev: number;
  net_rev: number;
  // Dynamic editable fields
  mkt: Record<string, number>;
  // Calculated fields
  total_mkt: number;
  pct_diff_last_month?: number;
  mkt_net_rev_ratio?: number;
  profit: number;
  // Status
  status: "pending" | "approved";
  // Person change info
  updated_by: string | null;
  updated_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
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
  mkt_channels: Array<{
    key: string;
    display_name: string;
  }>;
  define_mkt_fields: Array<{
    key: string;
    display_name: string;
  }>;
  mkt_fields: Record<string, Record<string, string>>;
  versions: string[]; // This month version only
};

export type CreateOrUpdateReportRequest = {
  portal: string;
  platform: string;
  report_month: string; // Format: yyyy-MM
  gross_rev: number;
  net_rev: number;
  mkt: Record<string, number>;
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
