export interface CampaignGeneralData {
  fullCampaignName: string;
  packageName: string;
  dailyBudget: number;
  targetCPA: number;
  status: GoogleStatus; //"PAUSED" | "ENABLED";
  locations: {
    positives: string[];
    negatives: string[];
  };
  languages: {
    positives: string[];
    negatives: string[];
  };
}

export enum GoogleStatus {
  UNKNOWN = "",
  ENABLED = "ENABLED",
  PAUSED = "PAUSED",
  REMOVED = "REMOVED",
}

export enum GoogleCampaignPlatform {
  GOOGLE = "GOOGLE",
  APPLE = "APPLE",
}

export interface GoogleCampaignCriteriaData {
  locations: string[],
  locationExcepts: string[],
  languages: string[],
}

export interface GoogleAdAssetData {
  id: string,
  performanceLabel: string,
  pinnedField: string,
  approvalStatus: string,
  reviewStatus: string,
  metrics: GoogleAdAssetMetricsData | null,
  lastUpdated: string | null,
}

export interface GoogleAdData {
  id: string,
  headlines: string[],
  descriptions: string[],
  images: string[],
  youtubeVideos: string[],
  assets: GoogleAdAssetData[],
  metrics: GoogleAdMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
}

export interface GoogleAdGroupData {
  id: string,
  adGroupName: string,
  status: GoogleStatus,
  ad: GoogleAdData,
  metrics: GoogleAdGroupMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
}

export interface GoogleCampaignBudgetData {
  id: string,
  name: string,
  amountMicros: string,
}

export interface GoogleAdAssetMetricsData {
  clicks: number,
  conversionRate: number,
  conversions: number,
  cost: number,
  costPerConversion: number,
  ctr: number,
  impressions: number,
}

export interface GoogleAdGroupMetricsData {
  clicks: number,
  conversionRate: number,
  conversions: number,
  cost: number,
  costPerConversion: number,
  ctr: number,
  impressions: number,
}

export interface GoogleAdMetricsData {
  clicks: number,
  conversionRate: number,
  conversions: number,
  cost: number,
  costPerConversion: number,
  ctr: number,
  impressions: number,
}

export interface GoogleCampaignMetricsData {
  clicks: number,
  conversionRate: number,
  conversions: number,
  cost: number,
  costPerConversion: number,
  ctr: number,
  impressions: number,
}

export interface GoogleCampaignData {
  id: string,
  name: string,
  status: GoogleStatus,
  campaignBudget: GoogleCampaignBudgetData,
  appId: string,
  appStore: GoogleCampaignPlatform,
  targetCpaMicros: string,
  criteria: GoogleCampaignCriteriaData,
  adGroups: GoogleAdGroupData[],
  startTime: string,
  endTime: string,
  metrics: GoogleCampaignMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
  servingStatus: string | null,
}

export type GoogleQueueData = {
  id: string;
  queue: string;
  jobClass: string;
  payload: string;
  payloadVerify: string;
  status: string;
  attempts: number;
  availableAt: string;
  reservedAt: string;
  doneAt: string;
  logs: string;
  createdAt: string;
  updatedAt: string;
};

export type ImageAccountData = {
  id: string;
  accountId: string;
  assetId: string;
  createdAt: string;
  imageId: string;
  imageMd5: string;
  url: string;
}

export type ImageLibraryData = {
  id: string;
  author: string;
  fileName: string;
  gameId: number;
  width: number;
  height: number;
  size: number;
  ratio: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  md5: string;
  mimeType: string;
  shared: boolean;
  status: string;
  accounts: ImageAccountData[];
}

export type YoutubeVideoAccountData = {
  id: string;
  accountId: string;
  assetId: string;
  videoId: string;
  videoMd5: string;
}

export type YoutubeVideoLibraryData = {
  id: string;
  author: string;
  gameId: number;
  fileName: string;
  shared: boolean;
  tags: string[];
  md5: string;
  youtubeVideoId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  accounts: YoutubeVideoAccountData[];
}