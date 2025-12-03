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

export interface GoogleAdAssetViewData {
  id: string,
  performanceLabel: string,
  pinnedField: string,
  approvalStatus: string,
  reviewStatus: string,
  policyTopicEntries: string,
  isEnabled: boolean,
  metrics: GoogleMetricsData | null,
  lastUpdated: string | null,
  asset: GoogleAdAssetData,
}

export interface GoogleAdAssetData {
  resourceName: string,
  type: string,
  text: string,
  youtubeVideoId: string,
  youtubeVideoTitle: string,
  imageUrl: string,
}

export interface GoogleAdData {
  id: string,
  headlines: string[],
  descriptions: string[],
  images: string[],
  youtubeVideos: string[],
  headlinesViews: GoogleAdAssetViewData[],
  descriptionsViews: GoogleAdAssetViewData[],
  imageViews: GoogleAdAssetViewData[],
  youtubeVideosViews: GoogleAdAssetViewData[],
  assets: GoogleAdAssetViewData[],
  metrics: GoogleMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
  reviewStatus: string | null,
  approvalStatus: string | null,
  policyTopicEntries: string | null,
}

export interface GoogleAdGroupData {
  id: string,
  adGroupName: string,
  status: GoogleStatus,
  ad: GoogleAdData,
  metrics: GoogleMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
}

export interface GoogleCampaignBudgetData {
  id: string,
  name: string,
  amountMicros: string,
}

export interface GoogleMetricsData {
  clicks: number,
  installs: number,
  spend: number,
  ctr: number,
  cpi: number,
  cpm: number,
  cpc: number,
  cti: number,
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
  metrics: GoogleMetricsData | null,
  lastUpdated: string | null,
  primaryStatus: string | null,
  primaryStatusReasons: string | null,
  servingStatus: string | null,
}

export type GoogleQueueData = {
  id: string;
  queue: string;
  jobClass: string;
  author: string;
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
  retryId: string;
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
  gameId: string;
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
  replication: ImageLibraryData | null;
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
  gameId: string;
  fileName: string;
  shared: boolean;
  tags: string[];
  md5: string;
  youtubeVideoId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  accounts: YoutubeVideoAccountData[];
  replication: YoutubeVideoLibraryData | null;
}

export type GoogleCampaignBudgetBiddingHistoryData = {
  id: string;
  campaignId: string;
  fromBudget: number;
  toBudget: number;
  fromBidding: number;
  toBidding: number;
  createdAt: string;
}

export type GoogleMediaTagData = {
  id: string;
  tag: string;
  slug: string;
  totalVideos: number;
  totalImages: number;
  createdAt: string;
  updatedAt: string;
}


export type GoogleCurrencyConstant = {
  currencyCode: string;
  currencyName: string;
  symbol: string;
  billableUnitMicros: number;
};