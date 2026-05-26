import { GoogleAdGroupData } from "./types-gg";

export type DataConfigCreator = {
  temporaryName: string;
  storeAppInfo: any;
  pageInfo: any;
  countries: CountryConfig[];
  game: GameConfig;
  budgets: number[];
  campaigns: any[];
  adsetConfig: any;
  adGroupConfig: any;
  restructureMode: string;
  optimizationGoal: string;
  imported?: boolean;
  structuredSuggestions?: boolean;
  sourceAdsetIds?: string[];
  sourceSuggestionIds?: string[];
  suggestionTracking?: {
    source: "smart_dashboard_insight_card";
    flow: "campaign";
    game: string;
    insightRunId: string;
    traceId?: string | null;
    suggestionsDraftKey: string;
    selectedSuggestionIds: string[];
  } | null;
};
export type DataConfigCreatorAdset = {
  campaigns: any[];
  budgets: number[];
  adsetConfig: any;
  adGroupConfig: any;
  restructureMode: string;
  dataUpdate?: any;
};
export type DataConfigCreatorAd = {
  campaigns: any[];
  adsets: any[];
  adGroupConfig: any;
  restructureMode: string;
  dataUpdate?: any;
};

export type CrossWorkspaceGameScope = {
  game_id: string;
  app_name: string;
  scope: "active" | "cross_jwt";
  workspace_code?: string;
  workspace_codes?: string[];
};

export type CrossWorkspaceScope = {
  scope_version: string;
  active: {
    workspace_code: string;
    ad_account_id: string;
  };
  ad_account_to_workspaces: Record<string, string[]>;
  workspace_to_ad_accounts: Record<string, string[]>;
  jwt_workspaces: string[];
  jwt_ad_accounts: string[];
  games: CrossWorkspaceGameScope[];
  fallback_used: boolean;
  generated_at: string;
};

export type UserConfig = {
  userCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  avatar: string;
  email: string;
  uId: number;
  isActive: boolean;
  permission: {
    admin: number;
  };
  manageAdAccounts: Array<{ name: string; id: string }>;
  manageGames: string[];
  managePages: string[];
  manageApps: string[];
  management?: {
    workspaces?: string[];
    ad_accounts?: string[];
    games?: string[];
  };
  workspaces: Array<{ workspaceCode: string; role: string }>;
  role: string;
  // Cross-workspace governance role for the GOVERNANCE workspace, sourced
  // from Python BE GET /api/v1/auth/me. Drives admin-v2 mutating endpoints
  // (principles archive/restore/approve). Null when the user has no
  // governance membership; the field is absent on legacy login payloads.
  governanceRole?: "admin" | "approverL1" | "approverL2" | "operator" | "member" | null;
};

export type LimitConfig = {
  code: string;
  name: string;
  note: string;
  maxValue: number;
};
export type TaskConfig = {
  title: string;
  displayName: string;
  avatar: string;
  date_str: string;
};

export type CampaignConfig = {
  id: string;
  campaignCode: string;
  campaignPlatformId: string;
  campaignName: string;
  campaignNameObj: NameCampaignConfig;
  delivery: string; // unknown
  bidStrategy: string; // unknown
  dailyBudget: number;
  totalDailyBudget: number;
  budget: number; // unknown
  reach: number; // unknown
  budgetRemain: number;
  status: string;
  createdTime: string;
  updatedTime: string;
  isActive: boolean;
  dataJson: any;
  adAccountId: string;
  adAccount: AdAccountConfig;
  insights: any;
  totalAdsets: number;
  totalAds: number;
  startTime: string;
  endTime: string;
  applicationId: string;
  storeUrl: string;
  fbPageId: string;
  fbInstagramUserId: string;
  optimizationGoal: string;
};
export type CreativeConfig = {
  id: string;
  name: string;
  thumbnail_url: string;
  object_story_spec: any;
  asset_feed_spec: any;
  degrees_of_freedom_spec: any;
};
export type AdConfig = {
  id: string;
  campaign_id: string;
  adset_id: string;
  name: string;
  status: string;
  creative: CreativeConfig;
  insights: any;
};
export type AdsetConfig = {
  id: string;
  campaign_id: string;
  name: string;
  effective_status: string;
  daily_budget: number;
  lifetime_budget: number;
  budget_remaining: number;
  total_ads: number;
  optimization_goal: string;
  billing_event: string;
  bid_strategy: string;
  destination_type: string;
  start_time: string;
  created_time: string;
  targeting: Record<string, unknown>;
  promoted_object: Record<string, unknown>;
  attribution_spec: Record<string, unknown>[];
  targeting_optimization_types: Record<string, unknown>[];
  excluded_custom_audiences: Record<string, unknown>[];
  custom_audiences: Record<string, unknown>[];
  campaign_attribution: string;
  campaign_name: string | null;
  campaign_app_code: string | null;
  campaign_country_code: string | null;
  campaign_type: string | null;
  campaign_platform: string | null;
  campaign_optimization_goal: string | null;
  status: string | null;
  campaign_name_obj: NameCampaignConfig;
  ads: AdConfig[];
  insights: any;
};
export type AdAccountConfig = {
  adAccountCode: string;
  adAccountId: string;
  adAccountName: string;
  adAccountType: "facebook" | "google";
  config: any;
  isActive: boolean;
};
export type NameCampaignConfig = {
  projectName: string;
  productCode: string;
  planCode: string;
  platform: string;
  campaignType: string;
  appCode: string;
  targetCode: string;
  date: string;
  isYoutube: string;
  country: string;
  isAppsflyer: string;
  note: string;
};

export type AppConfig = {
  appCode: string;
  workspaceCode: string;
  platform: string;
  name: string;
  applicationId: string;
  storeUrl: string;
  deepLink: string;
  logoUrl: string;
  manageWorkspaces: string[];
  haveEvent: number;
};
export type PageConfig = {
  pageCode: string;
  workspaceCode: string;
  pageId: string;
  instagramUserId: string;
  name: string;
  url: string;
  logoUrl: string;
  manageWorkspaces: string[];
};
export type SessionConfig = {
  sessionCode: string;
  appId: string;
  sessionTitle: string;
  sessionMode: string;
  creativeIntroduction: string;
  creativeInterest: string;
  creativeLocation: string;
  promptInstruction: string;
  latestTaskPrompt: string;
  promptTags: string[];
  refImages: any[];
  refIdentityImages: any[];
  options: any;
  promptGallery: any[];
  creativeTrees: any[];
  brainstorms: any[];
  createdTime: string;
  username: string;
  gameId: string;
};
export type ActivityConfig = {
  platform: string;
  idActivity: number;
  actCode: string;
  workspaceCode: string;
  appId: string;
  actionCode: string;
  createdTime: string;
  user: UserConfig;
  activityDetails: any;
  itemChanged: any;
  adAccountId: string;
  campaignId: string;
  adsetId: string;
  adId: string;
  campaignName: string;
  adsetName: string;
  adName: string;
};
export type TagConfig = {
  tag: string;
  totalAssets: number;
  totalCampaigns: number;
  color: string;
};
export type CountryConfig = {
  code: string;
  name: string;
};
export type GameConfig = {
  appNameID: string;
  appName: string;
  files: FileConfig[];
  introduction: string;
};

export type QueueGroupConfig = {
  idQueueGroup: number;
  groupCode: string;
  typeQueue: string;
  adAccountId: string;
  createdTime: string;
  updatedTime: string;
  totalQueue: number;
  totalCampaign: number;
  totalBudget: number;
  totalAdset: number;
  totalAd: number;
  status: string;
  statusApprovalWorkflow: string;
  finalApproveRole: string;
  workflowUpdatedAt: string;
  rejectedReason: string;
  creatorUser: UserConfig;
  workflowUser: UserConfig;
  queues: QueueConfig[];
  mainAction: string;
  optimizerAction: string;
  groupInformation: any;
  approvalData: any;
  creationType: string;
  groupNote: any;
};
export type QueueConfig = {
  idQueue: number;
  idQueueGroup: number;
  groupCode: string;
  adAccountId: string;
  runByOrder: number;
  status: string;
  action: string;
  createdTime: string;
  updatedTime: string;
  facebookResponse: any;
  facebookPayload: any;
  message: string;
  fbCampaignId: string;
  fbAdsetId: string;
  fbAdId: string;
  originalAdAccountId: string;
  originCampaignId: string;
  originAdsetId: string;
  extraData: any;
};

export type FileAssetConfig = {
  id: string;
  fileCode: string;
  originalName: string;
  fileName: string;
  filePath: string;
  filePathFull: string;
  thumbPath: string;
  thumbPathFull: string;
  url: string;
  fbImageHash: string;
  fbVideoId: string;
  videoThumbnailPath: string;
  videoThumbnailPathFull: string;
  fileType: string;
  imageSize: string;
  createdAt: number;
  metaData: any;
  assetCode: any;
};
export type FileConfig = {
  fileCode: string;
  fileType: string;
  fileName: string;
  filePath: string;
  filePathFull?: string;
  thumbPath: string;
  thumbPathFull?: string;
  imageSize: string;
  createdAt: number;
  metaData: any;
};
export type AssetConfig = {
  assetCode: string;
  assetName: string;
  assetType: string;
  fileCode: string;
  filePath: string;
  filePathFull: string;
  thumbPath: string;
  thumbPathFull: string;
  fbImageHash: string;
  fbVideoId: string;
  videoThumbnailPath: string;
  videoThumbnailPathFull: string;
  imageSize: string;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  creativeTitles: string[];
  creativeBodies: string[];
  creativePlacements: PlacementConfig[];
  advancedCreative: AdvantageCreativeConfig[];
  creativeAction: string;
  status: string;
  tags: string[];
  isShared: boolean;
  metaData: any;
};
export type PlacementConfig = {
  fileCode: string;
  filePath: string;
  filePathFull: string;
  videoThumbnailPath: string;
  videoThumbnailPathFull: string;
  fbImageHash: string;
  fbVideoId: string;
  imageSize: string;
  fileType: string;
  placement: string;
};
export type AdvantageCreativeConfig = {
  code: string;
  name: string;
  type: string;
  description: string;
  customize: any;
};

export type WorkspaceConfig = {
  workspaceCode: string;
  name: string;
  totalMembers: number;
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
  manageAdAccounts: Array<{ name: string; id: string; type: "facebook" | "google" }>;
  members: UserConfig[];
  managePages: string[];
  manageApps: string[];
  manageGames: string[];
  manageCountries: string[];
  telegramId: string;
};

export type UploadedImage = {
  id: string;
  base64: string;
  name: string;
};


export interface ObjectiveTypeOption {
  code: string
  value: string
  label: string
  color: string
}
