export type ReportResponse = {
  country: string;
  game_group: string;
  portal: string;
  platform: string;
  gross_rev: number;
  net_rev: number;
  fb_app_install: number;
  fb_boost_post: number;
  google: number;
  apple: number;
  avow: number;
  apploving: number;
  total_mkt: number;
  pct_diff_last_month?: number;
  mkt_net_rev_ratio?: number;
  profit: number;
  status: "Approved" | "Pending";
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
