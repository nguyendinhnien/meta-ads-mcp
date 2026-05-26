import {
  CampaignConfig,
  UserConfig,
  AdAccountConfig,
  NameCampaignConfig,
  AppConfig,
  CountryConfig,
  GameConfig,
  QueueConfig,
  AssetConfig,
  FileAssetConfig,
  PlacementConfig,
  WorkspaceConfig,
  PageConfig,
  SessionConfig,
  ActivityConfig,
  TagConfig,
  QueueGroupConfig,
  LimitConfig,
  AdvantageCreativeConfig,
  AdsetConfig,
  AdConfig,
  CreativeConfig,
} from "@/lib/types";
import {
  GoogleAdData,
  GoogleAdGroupData,
  GoogleCampaignData,
  GoogleCampaignPlatform,
  GoogleQueueData,
  ImageAccountData,
  ImageLibraryData,
  YoutubeVideoAccountData,
  YoutubeVideoLibraryData,
  GoogleAdAssetData,
  GoogleAdAssetViewData,
  GoogleMetricsData,
  GoogleCampaignBudgetBiddingHistoryData,
  GoogleMediaTagData,
  GoogleCurrencyConstant,
} from "./types-gg";
import axiosInstance from "@/lib/axios-instance";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import confetti from "canvas-confetti";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function resizeImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      try {
        const maxSize = 1024;
        let { width, height } = img;

        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        const base64 = canvas.toDataURL("image/jpeg", 0.7);
        resolve(base64);
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error("Failed to load image"));
    };

    const originalUrl = URL.createObjectURL(file);
    img.src = originalUrl;

    // Clean up original URL
    const originalOnload = img.onload;
    img.onload = (e) => {
      URL.revokeObjectURL(originalUrl);
      if (originalOnload) originalOnload.call(img, e);
    };
  });
}

export const generateBaseApiUrl = () => {
  return process.env.NEXT_PUBLIC_URL_API;
};

export const generateBaseOptimizerUrl = (version: "v1" | "v2" = "v1") => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_API}/api/${version}`;
};

export const generateBaseApiTrackingUrl = () => {
  return process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API + "/api/v1";
};

// BE Sprint 7 ship 2026-05-10 — chip filters + multi-agent picker
// require the V2 stream router (NIE-37). The V1 mirror still answers
// 200 but silently drops chip body fields (game_name / campaign_ids
// / metric_window) and downgrades the agent to generalist regardless
// of `?agent=<id>`. Always go through /api/v2 for the chat session
// + stream endpoints. Agent catalog / mcp-tools also live under
// /api/v2/agent — same helper covers both.
export const generateBaseAgentApiUrl = () => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v2`;
};

export const formatUser = (data: any) => {
  if (!data?.user_code && !data?.userCode) {
    return null;
  }
  let obj = {
    userCode: data.user_code ? data.user_code : data.userCode,
    username: data.username,
    fullName: data.full_name ? data.full_name : data.fullName,
    firstName: data.first_name ? data.first_name : data.firstName,
    lastName: data.last_name ? data.last_name : data.lastName,
    avatar: data.avatar,
    isActive: data.active,
    email: data.email,
  };

  obj = {
    ...obj,
    ...(data.permission && { permission: data.permission ?? {} }),
    ...(data.manageAdAccounts && {
      manageAdAccounts: data.manageAdAccounts ?? [],
    }),
    ...(data.manage_ad_accounts && {
      manageAdAccounts: data.manage_ad_accounts ?? [],
    }),
    ...(data.workspaces && {
      workspaces: data.workspaces ? data.workspaces.map(formatRoleWorkspace) : [],
    }),
    ...(data.manage_games && {
      manageGames: data.manage_games ?? [],
    }),
    ...(data.manage_pages && {
      managePages: data.manage_pages ?? [],
    }),
    ...(data.manage_apps && {
      manageApps: data.manage_apps ?? [],
    }),
    ...("management" in data && {
      management: data.management ?? {},
    }),
    // Pass through governance_role / governanceRole when present so the
    // GOVERNANCE-workspace role from /auth/me survives the format pass.
    // Null is meaningful (user not in governance ws) — keep it; only strip
    // when the field is fully absent.
    ...("governanceRole" in data && { governanceRole: data.governanceRole }),
    ...("governance_role" in data && { governanceRole: data.governance_role }),
  };

  return obj as UserConfig;
};
export const formatRoleWorkspace = (data: any) => {
  const obj = {
    workspaceCode: data.workspace_code,
    role: data.role,
  };

  return obj;
};

export const formatApp = (data: any) => {
  if (!data.application_id) {
    return null;
  }
  const obj = {
    appCode: data.app_code,
    platform: data.platform,
    name: data.name,
    applicationId: data.application_id,
    storeUrl: data.store_url,
    deepLink: data.deep_link,
    logoUrl: data.logo_url,
    manageWorkspaces: data.manage_workspaces ?? [],
    haveEvent: data.have_event ?? 0,
  };

  return obj as AppConfig;
};
export const formatPage = (data: any) => {
  const obj = {
    pageCode: data.page_code,
    pageId: data.page_id,
    instagramUserId: data.instagram_user_id,
    name: data.name,
    url: data.url,
    logoUrl: data.logo_url,
    manageWorkspaces: data.manage_workspaces ?? [],
  };

  return obj as PageConfig;
};
export const formatSession = (data: any) => {
  const obj = {
    sessionCode: data.session_code,
    appId: data.app_id,
    sessionTitle: data.session_title,
    sessionMode: data.session_mode,
    creativeIntroduction: data.creative_introduction,
    creativeInterest: data.creative_interest,
    creativeLocation: data.creative_location,
    promptInstruction: data.prompt_instruction,
    latestTaskPrompt: data.latest_task_prompt,
    promptTags: data.prompt_tags,
    refImages: data.ref_images.map((img: any) => formatFileAsset(img)),
    refIdentityImages: data.ref_identity_images.map((img: any) => formatFileAsset(img)),
    options: data.options,
    promptGallery: data.prompt_gallery.map((img: any) => formatFileAsset(img)),
    creativeTrees: data.creative_trees,
    brainstorms: data.brainstorms,
    createdTime: data.created_time,
    username: data.username,
    gameId: data.game_id,
  };

  return obj as SessionConfig;
};
export const formatActivity = (data: any) => {
  const obj = {
    idActivity: data.id_activity,
    platform: data.platform,
    actCode: data.act_code,
    workspaceCode: data.workspace_code,
    appId: data.app_id,
    actionCode: data.action_code,
    createdTime: data.created_time,
    user: formatUser(data.user),

    activityDetails: data.activity_details,
    itemChanged: data.item_changed,

    adAccountId: data.ad_account_id,
    campaignId: data.campaign_id,
    adsetId: data.adset_id,
    adId: data.ad_id,
    campaignName: data.campaign_name,
    adsetName: data.adset_name,
    adName: data.ad_name,
  };

  return obj as ActivityConfig;
};
export const formatCountry = (data: any) => {
  if (!data.country_code) {
    return null;
  }
  const obj = {
    code: data.country_code,
    name: data.name_country,
  };

  return obj as CountryConfig;
};
export const formatGame = (data: any) => {
  const obj = {
    appNameID: data.AppNameID,
    appName: data.AppName,
    introduction: data.introduction,
    files: data?.files?.map((file: any) => formatFileAsset(file)) ?? [],
  };

  return obj as GameConfig;
};
export const formatLimit = (data: any) => {
  const obj = {
    name: data.name,
    code: data.code_limit,
    note: data.note,
    maxValue: data.max_value,
  };

  return obj as LimitConfig;
};
export const formatAdvantageCreative = (data: any) => {
  const obj = {
    type: data.type,
    name: data.name,
    code: data.code,
    description: data.description,
  };

  return obj as AdvantageCreativeConfig;
};

export const formatCampaign = (data: any) => {
  if (!data.campaign_code) {
    return null;
  }
  const obj = {
    campaignCode: data.campaign_code,
    campaignPlatformId: data.campaign_platform_id,
    campaignName: data.campaign_name,
    campaignNameObj: formatNameCampaign(data.campaign_name.split("|")),
    delivery: data.delivery,
    budget: parseFloat(data.budget),
    reach: data.reach,
    budgetRemain: parseFloat(data.budget_remain ?? 0),
    status: data.status,
    createdTime: data.created_time,
    updatedTime: data.updated_time,
    isActive: data.is_active,
    dataJson: data.data_json,
    insights: data.insights ?? [],
    adAccountId: data.ad_account_id,
    adAccount: formatAdAccount(data.ad_account),
    // Campaign Budget
    bidStrategy: data.bid_strategy,
    dailyBudget: parseFloat(data.daily_budget),
    totalDailyBudget: parseFloat(data.total_daily_budget),
    totalAdsets: data.total_adsets,
    totalAds: data.total_ads,
    startTime: data.start_time,
    endTime: data.end_time,
    applicationId: data.application_id,
    storeUrl: data.store_url,
    fbPageId: data.fb_page_id,
    fbInstagramUserId: data.fb_instagram_user_id,
    optimizationGoal: data.optimization_goal,
  };

  return obj as CampaignConfig;
};
export const formatAdsetCreator = (data: any) => {
  if (!data.adset_platform_id) {
    return null;
  }
  const obj = {
    id: data.adset_platform_id,
    campaign_id: data.campaign_platform_id,
    name: data.adset_name,
    daily_budget: data.daily_budget,
    total_ads: data.total_ads,
    lifetime_budget: data.lifetime_budget,
    budget_remaining: data.budget_remaining,
    optimization_goal: data.optimization_goal,
    status: data.status,
    created_time: data.created_time,
    campaign_name: data.campaign_name,
    campaign_name_obj: formatNameCampaign(data.campaign_name.split("|")),
    campaign_optimization_goal: data.campaign_optimization_goal,
    ads: data.ads.map(formatAdCreator),
    insights: data?.insights ?? [],
    targeting: data.data_json?.targeting ?? null,
    saved_audience: data.data_json?.saved_audience ?? null,
  };

  return obj as unknown as AdsetConfig;
};
export const formatAdCreator = (data: any) => {
  if (!data.ad_platform_id) {
    return null;
  }
  const obj = {
    id: data.ad_platform_id,
    adset_id: data.adset_platform_id,
    campaign_id: data.campaign_platform_id,
    name: data.ad_name,
    status: data.status,
    creative: formatCreativeCreator(data.creative),
    insights: data.insights ?? [],
  };

  return obj as AdConfig;
};
export const formatCreativeCreator = (data: any) => {
  if (!data.id) {
    return null;
  }
  const obj = {
    id: data.id,
    name: data.name,
    thumbnail_url: data.thumbnail_url,
    object_story_spec: data.object_story_spec,
    asset_feed_spec: data.asset_feed_spec,
    degrees_of_freedom_spec: data.degrees_of_freedom_spec,
  };

  return obj as CreativeConfig;
};

export const formatAdsetObj = (data: any) => {
  const obj = {
    adsetId: data.adset_id,
    campaignId: data.campaign_id,
  };

  return obj;
};
export const formatAdObj = (data: any) => {
  const obj = {
    adId: data.ad_id,
    campaignId: data.campaign_id,
  };

  return obj;
};

export const formatGGMetrics = (data: any) => {
  const obj = {
    clicks: Number(data?.clicks ?? 0),
    installs: Number(data?.installs ?? 0),
    spend: Number(data?.spend ?? 0),
    cpi: Number(data?.cpi ?? 0),
    cpm: Number(data?.cpm ?? 0),
    cpc: Number(data?.cpc ?? 0),
    cti: Number(data?.cti ?? 0),
    impressions: Number(data?.impressions ?? 0),
    ctr: Number(data?.ctr ?? 0),
  };
  return obj as GoogleMetricsData;
};

export const formatGGAdGroup = (data: any) => {
  if (!data.ad_group_id) {
    return null;
  }
  const obj = {
    id: data.ad_group_id,
    adGroupName: data.ad_group_name,
    status: data.status,
    ad: formatGGAd(data.ad),
    startTime: data.start_date,
    endTime: data.end_date,
    metrics: formatGGMetrics(data.metrics),
    lastUpdated: data.last_updated,
    primaryStatus: data.primary_status,
    primaryStatusReasons: data.primary_status_reasons,
  };
  return obj as GoogleAdGroupData;
};

export const formatGGAd = (data: any) => {
  if (data == null) {
    return null;
  }
  const obj = {
    id: data.ad_id,
    headlines: data.headlines,
    descriptions: data.descriptions,
    images: data.images,
    youtubeVideos: data.youtube_videos,
    assets: data.asset_views.map(formatGGAdAssetView),
    metrics: formatGGMetrics(data.metrics),
    imageViews: data.asset_views
      .filter((asset: any) => asset.type === "IMAGE")
      .map(formatGGAdAssetView),
    youtubeVideosViews: data.asset_views
      .filter((asset: any) => asset.type === "YOUTUBE_VIDEO")
      .map(formatGGAdAssetView),
    headlinesViews: data.asset_views
      .filter((asset: any) => asset.type === "HEADLINE")
      .map(formatGGAdAssetView),
    descriptionsViews: data.asset_views
      .filter((asset: any) => asset.type === "DESCRIPTION")
      .map(formatGGAdAssetView),
    lastUpdated: data.last_updated,
    primaryStatus: data.primary_status,
    primaryStatusReasons: data.primary_status_reasons,
    reviewStatus: data.review_status,
    approvalStatus: data.approval_status,
    policyTopicEntries: data.policy_topic_entries,
  };
  return obj as GoogleAdData;
};

export const formatGGAdAssetView = (data: any) => {
  const obj = {
    id: data.id,
    type: data.field_type == "MARKETING_IMAGE" ? "IMAGE" : data.field_type,
    asset: formatGGAdAsset(data.asset),
    performanceLabel: data.performance_label,
    pinnedField: data.pinned_field,
    approvalStatus: data.approval_status,
    reviewStatus: data.review_status,
    policyTopicEntries: data.policy_topic_entries,
    isEnabled: data.is_enable,
    metrics: formatGGMetrics(data.metrics),
    lastUpdated: data.last_updated,
  };
  return obj as GoogleAdAssetViewData;
};

export const formatGGAdAsset = (data: any) => {
  if (data == null) {
    return null;
  }
  const obj = {
    resourceName: data.resource_name,
    type: data.type,
    text: data.text_asset,
    youtubeVideoId: data.youtube_video_id,
    youtubeVideoTitle: data.youtube_video_title,
    imageUrl: data.image_url,
  };
  return obj as GoogleAdAssetData;
};

export const formatGGCampaign = (data: any) => {
  if (!data.resource_name) {
    return null;
  }
  const obj = {
    id: data.campaign_id,
    name: data.campaign_name,
    status: data.status, //GoogleStatus,
    campaignBudget: {
      id: data.budget?.budget_id ?? "0",
      name: data.budget?.budget_name ?? "",
      amountMicros: data.budget?.amount_micros ?? 0,
    },
    appId: data.app_id,
    appStore: data.app_store as GoogleCampaignPlatform,
    targetCpaMicros: data.target_cpa_micros,
    criteria: {
      locations: data.criteria
        .filter((criterion: any) => criterion.type == "LOCATION" && !criterion.negative)
        .map((criterion: any) => criterion.criterion_id),
      locationExcepts: data.criteria
        .filter((criterion: any) => criterion.type == "LOCATION" && criterion.negative)
        .map((criterion: any) => criterion.criterion_id),
      languages: data.criteria
        .filter((criterion: any) => criterion.type == "LANGUAGE" && !criterion.negative)
        .map((criterion: any) => criterion.criterion_id),
    },
    adGroups: data.ad_groups.map(formatGGAdGroup),
    startTime: data.start_date,
    endTime: data.end_date,
    metrics: formatGGMetrics(data.metrics),
    lastUpdated: data.last_updated,
    primaryStatus: data.primary_status,
    primaryStatusReasons: data.primary_status_reasons,
    servingStatus: data.serving_status,
  };
  // console.log(obj);
  return obj as GoogleCampaignData;
};

export const formatGGYoutubeVideoLibrary = (data: any): YoutubeVideoLibraryData | null => {
  if (!data.id) {
    return null;
  }
  const obj = {
    id: data.id,
    author: data.author,
    gameId: data.game_id,
    fileName: data.file_name,
    shared: data.shared,
    tags: JSON.parse(data.tags),
    md5: data.md5,
    youtubeVideoId: data.youtube_video_id,
    status: data.status,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    accounts: data.accounts.map(formatGGYoutubeVideoAccount),
    replication: data.replication ? formatGGYoutubeVideoLibrary(data.replication) : null,
  };
  return obj as YoutubeVideoLibraryData;
};

export const formatGGYoutubeVideoAccount = (data: any) => {
  const obj = {
    id: data.id,
    accountId: data.account_id,
    assetId: data.asset_id,
    videoId: data.video_id,
    videoMd5: data.video_md5,
  };
  return obj as YoutubeVideoAccountData;
};

export const formatGGImageLibrary = (data: any): ImageLibraryData | null => {
  if (!data.id) {
    return null;
  }
  const obj = {
    id: data.id,
    author: data.author,
    fileName: data.file_name,
    gameId: data.game_id,
    width: data.width,
    height: data.height,
    size: data.size,
    ratio: data.ratio,
    tags: JSON.parse(data.tags),
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    md5: data.md5,
    mimeType: data.mime_type,
    shared: data.shared,
    status: data.status,
    accounts: data.accounts.map(formatGGImageAccount),
    replication: data.replication ? formatGGImageLibrary(data.replication) : null,
  };
  return obj as ImageLibraryData;
};

export const formatGGImageAccount = (data: any) => {
  const obj = {
    id: data.id,
    accountId: data.account_id,
    assetId: data.asset_id,
    createdAt: data.created_at,
    imageId: data.image_id,
    imageMd5: data.image_md5,
    url: data.url,
  };
  return obj as ImageAccountData;
};

export const formatGGQueue = (data: any) => {
  const obj = {
    id: data.id,
    queue: data.queue,
    jobClass: data.job_class,
    author: data.author,
    payload: data.payload,
    payloadVerify: data.payload_verify,
    status: data.status,
    attempts: data.attempts,
    availableAt: data.available_at,
    reservedAt: data.reserved_at,
    doneAt: data.done_at,
    logs: data.logs,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    retryId: data.retry_id,
  };
  return obj as GoogleQueueData;
};

export const formatGGCampaignBudgetBiddingHistory = (data: any) => {
  const obj = {
    id: data.id,
    campaignId: data.campaign_id,
    fromBudget: Number(data.from_budget) / 1000000,
    toBudget: Number(data.to_budget) / 1000000,
    fromBidding: Number(data.from_bidding) / 1000000,
    toBidding: Number(data.to_bidding) / 1000000,
    createdAt: data.created_at,
  };
  return obj as GoogleCampaignBudgetBiddingHistoryData;
};

export const formatGGMediaTag = (data: any) => {
  const obj = {
    id: data.id,
    tag: data.tag,
    slug: data.slug,
    totalVideos: data.total_videos,
    totalImages: data.total_images,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
  return obj as GoogleMediaTagData;
};

export const formatGGCurrencyConstant = (data: any) => {
  const obj = {
    currencyCode: data.CurrencyCode,
    currencyName: data.CurrencyName,
    symbol: data.Symbol,
    billableUnitMicros: data.BillableUnitMicros,
  };
  return obj as GoogleCurrencyConstant;
};

export const formatTag = (data: any) => {
  const obj = {
    tag: data.tag,
    totalAssets: data.total_assets,
    totalCampaigns: data.total_campaigns,
    color: data.color,
  };

  return obj as TagConfig;
};

export const formatQueue = (data: any) => {
  if (!data.id_queue) {
    return null;
  }
  const obj = {
    idQueue: data.id_queue,
    idQueueGroup: data.id_queue_group,
    groupCode: data.group_code,
    adAccountId: data.ad_account_id,
    runByOrder: data.run_by_order,
    action: data.action,
    status: data.status,
    createdTime: data.created_time,
    updatedTime: data.updated_time,
    facebookResponse: data.facebook_response,
    message: data.message,
    fbCampaignId: data.fb_campaign_id,
    fbAdsetId: data.fb_adset_id,
    fbAdId: data.fb_ad_id,
    facebookPayload: data.facebook_payload,
    originalAdAccountId: data.original_ad_account_id,
    originCampaignId: data.origin_campaign_id,
    originAdsetId: data.origin_adset_id,
    extraData: data.extra_data,
  };

  return obj as QueueConfig;
};
export const formatQueueGroup = (data: any) => {
  if (!data.id_queue_group) {
    return null;
  }
  const obj = {
    idQueueGroup: data.id_queue_group,
    groupCode: data.group_code,
    typeQueue: data.type_queue,
    adAccountId: data.ad_account_id,
    createdTime: data.created_time,
    updatedTime: data.updated_time,
    totalQueue: data.total_queue,
    totalCampaign: data.total_campaign,
    totalBudget: data.total_budget,
    totalAdset: data.total_adset,
    totalAd: data.total_ad,
    status: data.status,
    statusApprovalWorkflow: data.status_approval_workflow,
    finalApproveRole: data.final_approve_role,
    workflowUpdatedAt: data.workflow_updated_at,
    rejectedReason: data.rejected_reason,
    creatorUser: formatUser(data.creator_user),
    workflowUser: formatUser(data.workflow_user),
    queues: data.queues.map(formatQueue),
    mainAction: data.main_action,
    optimizerAction: data.optimizer_action,
    groupInformation: data.group_information,
    approvalData: data.approval_data,
    creationType: data.creation_type,
    groupNote: data.group_note,
  };

  return obj as QueueGroupConfig;
};
export const formatAdAccount = (data: any) => {
  if (!data.ad_account_code) {
    return null;
  }
  const obj = {
    adAccountCode: data.ad_account_code,
    adAccountId: data.ad_account_id,
    adAccountName: data.ad_account_name,
    adAccountType: data.ad_account_type,
    config: data.config,
    isActive: data.is_active,
  };

  return obj as AdAccountConfig;
};
export const formatFileAsset = (data: any) => {
  const obj = {
    id: data.file_code,
    fileCode: data.file_code,
    originalName: data.origin_name,
    fileName: data.file_name,
    filePath: data.file_path,
    filePathFull: data.file_path_full,
    thumbPath: data.thumb_path,
    thumbPathFull: data.thumb_path_full,
    url: data.thumb_path_full,
    fileType: data.file_type,
    fbImageHash: data.fb_image_hash,
    fbVideoId: data.fb_video_id,
    videoThumbnailPath: data.video_thumbnail_path,
    videoThumbnailPathFull: data.video_thumbnail_path_full,
    imageSize: data.image_size,
    createdAt: data.created_at,
    assetCode: data.asset_code,
  };
  return obj as FileAssetConfig;
};
export const reFormatFileAsset = (data: any) => {
  const obj = {
    id: data.id,
    asset_code: data.assetCode,
    file_code: data.fileCode,
    original_name: data.originalName,
    file_name: data.fileName,
    file_path: data.filePath,
    file_path_full: data.filePathFull,
    thumb_path: data.thumbPath,
    thumb_path_full: data.thumbPathFull,
    file_type: data.fileType,
    fb_image_hash: data.fbImageHash,
    fb_video_id: data.fbVideoId,
    video_thumbnail_path: data.videoThumbnailPath,
    video_thumbnail_path_full: data.videoThumbnailPathFull,
    image_size: data.imageSize,
    created_at: data.createdAt,
  };
  return obj;
};

export const formatAsset = (data: any) => {
  const obj = {
    assetCode: data.asset_code,
    assetName: data.asset_name,
    assetType: data.asset_type,
    fileCode: data.file_code,
    filePath: data.file_path,
    filePathFull: data.file_path_full,
    thumbPath: data.thumb_path,
    thumbPathFull: data.thumb_path_full,
    fbImageHash: data.fb_image_hash,
    fbVideoId: data.fb_video_id,
    videoThumbnailPath: data.video_thumbnail_path,
    videoThumbnailPathFull: data.video_thumbnail_path_full,
    imageSize: data.image_size,
    isActive: data.is_active,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    creativeTitles: data.creative_titles,
    creativeBodies: data.creative_bodies,
    creativeAction: data.creative_action,
    creativePlacements: data.creative_placements
      ? data.creative_placements.map(formatPlacement)
      : [],
    advancedCreative: data.advanced_creative
      ? data.advanced_creative.map(formatAdvancedCreative)
      : [],
    tags: data.tags,
    status: data.status,
    isShared: data.is_shared > 0,
    metaData: data.meta_data ?? {},
  };

  return obj as AssetConfig;
};
export const formatPlacement = (data: any) => {
  const obj = {
    fileCode: data.file_code,
    filePath: data.file_path,
    filePathFull: data.file_path_full ?? "",
    videoThumbnailPath: data.video_thumbnail_path ?? "",
    videoThumbnailPathFull: data.video_thumbnail_path_full ?? "",
    fbImageHash: data.fb_image_hash ?? "",
    fbVideoId: data.fb_video_id ?? "",
    imageSize: data.image_size,
    fileType: data.file_type,
    placement: data.placement,
  };

  return obj as PlacementConfig;
};
export const formatAdvancedCreative = (data: any) => {
  const obj = {
    code: data.code,
    customize: data.customize,
  };

  return obj as AdvantageCreativeConfig;
};
export const formatWorkspace = (data: any) => {
  const obj = {
    workspaceCode: data.workspace_code,
    totalMembers: data.total_members,
    members: data.members.map((member: any) => formatMember(member)),
    name: data.name,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    manageAdAccounts: data.manage_ad_accounts,
    managePages: data.manage_pages,
    manageApps: data.manage_apps,
    manageGames: data.manage_games,
    manageCountries: data.manage_countries,
    isActive: data.is_active == 1,
    telegramId: data.telegram_id,
  };

  return obj as WorkspaceConfig;
};
const formatMember = (data: any) => {
  const obj = {
    userCode: data.user_code,
    role: data.role,
    username: data.username,
  };
  return obj;
};

export async function collectLog({
  adAccountId = "",
  userCode = "",
  log_action = "",
  extra_1 = "",
  extra_2 = "",
  extra_3 = "",
  extra_4 = "",
  extra_5 = "",
}) {
  let url = generateBaseApiUrl() + "/v1/collect/?";
  let path = replaceParam("code", window.location.href, "XXXXX");
  path = replaceParam("token", path, "XXXXX");
  url += "path=" + encodeURIComponent(path);
  url += "&user_code=" + userCode;
  url += "&ad_account_id=" + adAccountId;
  url += "&log_action=" + log_action;
  url += "&extra_1=" + extra_1;
  url += "&extra_2=" + extra_2;
  url += "&extra_3=" + extra_3;
  url += "&extra_4=" + extra_4;
  url += "&extra_5=" + extra_5;
  try {
    const response = await axiosInstance.get(`${url}`);
    const data = response.data;
    if (data.result !== "success") {
      throw new Error(data.message);
    }
    return data;
  } catch (error) {
    console.log(error);
  } finally {
  }
}
export async function collectErrorLog({
  title = "",
  message = "",
  extra_1 = "",
  extra_2 = "",
  extra_3 = "",
  extra_4 = "",
  extra_5 = "",
}) {
  const url = generateBaseApiUrl() + "/v1/error";

  const fields = {
    title,
    message,
    extra_1,
    extra_2,
    extra_3,
    extra_4,
    extra_5,
  };

  try {
    const response = await axiosInstance.post(url, fields, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {}
}

function replaceParam(key: string, sourceURL: string, strReplace: string): string {
  let rtn = sourceURL.split("?")[0],
    param: string,
    params_arr: string[] = [];
  const queryString = sourceURL.indexOf("?") !== -1 ? sourceURL.split("?")[1] : "";
  if (queryString !== "") {
    params_arr = queryString.split("&");
    for (let i = params_arr.length - 1; i >= 0; i -= 1) {
      param = params_arr[i].split("=")[0];
      if (param === key) {
        params_arr.splice(i, 1);
        if (strReplace != "") params_arr.push(key + "=" + strReplace);
      }
    }
    if (params_arr.length) rtn = rtn + "?" + params_arr.join("&");
  }
  return rtn;
}

export function formatCurrencyUSD(
  amount: number,
  showDecimal: boolean = true,
  locale: string = "en-US",
  currency: string = "USD",
): string {
  if (isNaN(amount)) return "";

  // If amount is an integer or has only .00, show no decimals
  const isWhole = Number.isInteger(amount) || (amount * 100) % 100 === 0;
  const minFrac = showDecimal && !isWhole ? 2 : 0;
  const maxFrac = showDecimal && !isWhole ? 2 : 0;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(amount);
}

export function formatCurrency(
  amount: number,
  showDecimal: boolean = true,
  locale: string = "en-US",
  currency: string = "USD",
): string {
  if (isNaN(amount)) return "";

  amount = amount / 100; // Convert cents to dollars

  // If amount is an integer or has only .00, show no decimals
  const isWhole = Number.isInteger(amount) || (amount * 100) % 100 === 0;
  const minFrac = showDecimal && !isWhole ? 2 : 0;
  const maxFrac = showDecimal && !isWhole ? 2 : 0;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(amount);
}
// create function show percent with 2 decimal
export const formatPercent = (percent: number) => {
  // if percent is not a number, return empty string
  if (isNaN(percent)) return "";
  // if percent is 0, return 0%
  if (percent === 0) return "0%";
  // format percent with 2 decimal
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(percent / 100);
};

export const formatNumberWithThousandSeparator = (number: number, showDecimal: boolean = false) => {
  // if number is not a number, return empty string
  if (isNaN(number) || number === 0) return "";
  const isWhole = Number.isInteger(number) || (number * 100) % 100 === 0;
  const minFrac = showDecimal && !isWhole ? 2 : 0;
  const maxFrac = showDecimal && !isWhole ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(number);
};
// format number with no decimal if decimal is 0
// if decimal is not 0, show 2 decimal
// if number is not a number, return empty String
export const formatNumber = (number: number, showDecimal: boolean = true) => {
  // if number is not a number, return empty string
  if (isNaN(number) || number == 0) return "";
  // if number is a integer, return number
  if (Number.isInteger(number)) return number;
  // if showDecimal is false, return number with no decimal
  if (!showDecimal) return Math.floor(number);
  // if showDecimal is true, return number with 2 decimal
  return parseFloat(number.toFixed(2));
};

// create function to show date time in format from 2025-02-05T13:49:34+0700
export const formatDateTime = (dateTime: string, onlyDate?: boolean) => {
  // if dateTime is not a string, return empty string
  if (typeof dateTime !== "string") return "";

  // if dateTime is empty, return empty string
  if (dateTime.trim() === "") return "N/A";

  // create new Date object from dateTime string
  const date = new Date(dateTime);

  // Giờ server là +7 nên cần trừ đi offset để lấy giờ đúng
  // const offset = new Date().getTimezoneOffset(); // Default giờ server là giờ VN
  const offset = 0; // Giờ server đã set về +7
  date.setHours(date.getHours() - offset / 60);

  // Options for date formatting
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Ho_Chi_Minh", // Vietnam timezone
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  };

  const dateTxt = date.toLocaleDateString("vi-VN", options);
  if (onlyDate) {
    // If onlyDate is true, return only date part
    return dateTxt.split(" ")[1].trim();
  }

  // return formatted date time
  return dateTxt;
};

// Format time as relative time ago (e.g., "1 minute ago", "2 hours ago", "3 days ago")
export const formatTimeAgo = (dateTime: string): string => {
  // if dateTime is not a string, return empty string
  if (typeof dateTime !== "string") return "";

  // if dateTime is empty, return empty string
  if (dateTime.trim() === "") return "N/A";

  // create new Date object from dateTime string
  const date = new Date(dateTime);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  // If the date is in the future, return "just now"
  if (diffInSeconds < 0) {
    return "just now";
  }

  // Less than 60 seconds
  if (diffInSeconds < 60) {
    return "just now";
  }

  // Less than 1 hour
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  // Less than 1 day
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }

  // Less than 1 week
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }

  // Less than 1 month (approximately 30 days)
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} ${diffInWeeks === 1 ? "week" : "weeks"} ago`;
  }

  // Less than 1 year (approximately 365 days)
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? "month" : "months"} ago`;
  }

  // More than 1 year
  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} ${diffInYears === 1 ? "year" : "years"} ago`;
};

export const parseCampaignFacebook = (
  fbCampaign: any,
  overwriteCampaign: any,
  fbAdsets: any,
  fbAds: any,
  apps: AppConfig[] | undefined,
  countries: any,
  pages: any,
): any => {
  const nameParts = fbCampaign.name?.split("|") ?? [];

  const nameFormatted = formatNameCampaign(nameParts);

  const note = overwriteCampaign?.nameObj.note ? " " + overwriteCampaign?.nameObj.note : "";
  const nameObj = {
    ...nameFormatted,
    note: nameFormatted.note + note,
  };

  let adsets = [];
  // let creatives = [];

  if (overwriteCampaign.zps_action == "create") {
  }
  adsets = (Array.isArray(fbAdsets) ? fbAdsets : []).map((adset: any) => {
    const zps_action = overwriteCampaign.zps_action == "create" ? "create" : "no_change";

    const newAds = (Array.isArray(fbAds) ? fbAds : [])
      .filter((ad: any) => ad.adset_id === adset.id)
      .map((ad: any) => {
        return {
          ...ad,
          creative: {
            ...ad.creative,
            zps_action,
          },
          zps_action,
        };
      });

    const newAdset = {
      ...adset,
      zps_action,
      ads: newAds,
    };
    return formatAdset(newAdset);
  });

  // Find page in first creative
  /* creatives = fbAds.reduce((acc: any, ad: any) => {
    acc.push(ad.creative);
    return [...acc];
  }, []); */
  // find promoted_object in first adsets
  const firstAppInAdsets = fbAdsets[0]?.promoted_object ?? {};
  // Find platform by Url
  const platform = firstAppInAdsets?.object_store_url?.includes("google.com") ? "Android" : "iOS";
  const appInfo = apps?.find(
    (app: AppConfig) =>
      app.applicationId === firstAppInAdsets.application_id && app.platform === platform,
  );
  // const appInfo = apps?.find((app: AppConfig) => app.applicationId === firstAppInAdsets.application_id);

  // Find country in first adsets
  // const firstCountryInAdsets = adsets[0]?.targeting?.geo_locations?.countries[0] ?? "";
  const firstCountry =
    countries?.find((country: any) => country.code === nameFormatted.country.toLocaleUpperCase()) ??
    {};

  const firstPageInAd = fbAds[0]?.creative?.object_story_spec ?? {};
  const pageInfo = pages?.find((page: any) => page.pageId === firstPageInAd.page_id);

  const campaignDefault = {
    nameObj,
    name: joinNameCampaign(nameObj, 0),
    objective: overwriteCampaign.objective,
    status: overwriteCampaign.status,
    special_ad_categories: overwriteCampaign.special_ad_categories,
    is_skadnetwork_attribution: appInfo?.platform === "iOS",
    promoted_object: firstAppInAdsets,
    adsets,
    storeAppInfo: appInfo,
    pageInfo,
    country: firstCountry,
    ...(overwriteCampaign.id && { id: overwriteCampaign.id }),
    ...(fbCampaign.daily_budget && {
      daily_budget: fbCampaign.daily_budget,
    }),
    ...(fbCampaign.bid_strategy && {
      bid_strategy: fbCampaign.bid_strategy,
    }),
    ...(overwriteCampaign.daily_budget && { daily_budget: overwriteCampaign.daily_budget }),
    ...(overwriteCampaign.bid_strategy && { bid_strategy: overwriteCampaign.bid_strategy }),
    zps_action: overwriteCampaign.zps_action,
    optimization_goal: overwriteCampaign.optimization_goal ?? "",
  };

  return campaignDefault;
};

export const convertCampaignToFacebookPayload = (campaign: any): any => {
  const adsets = campaign.adsets.map((adset: any) => {
    return convertAdsetToFacebookPayload(adset, campaign);
  });

  const creatives = campaign.adsets.reduce((acc: any, adset: any) => {
    const ads = adset.ads.map((ad: any) => ad.creative);
    return [...acc, ...ads];
  }, []);

  const newCreatives = creatives.map((creative: any) => {
    return convertCreativeToFacebookPayload(creative, campaign);
  });

  const payload = {
    name: campaign.name,
    objective: campaign.objective,
    status: campaign.status, // ACTIVE, PAUSED, DELETED, ARCHIVED
    // status: "PAUSED",
    special_ad_categories: campaign.special_ad_categories,
    is_skadnetwork_attribution: campaign.storeAppInfo.platform === "iOS",
    ...(campaign.storeAppInfo.platform === "iOS" && {
      promoted_object: {
        application_id: campaign.storeAppInfo.applicationId,
        object_store_url: campaign.storeAppInfo.storeUrl,
      },
    }),
    adsets,
    creatives: newCreatives,
  };

  removeId(payload);

  return payload;
};
export const convertAdsetToFacebookPayload = (adset: any, campaign: any): any => {
  const ads = adset.ads.map(convertAdToFacebookPayload);

  const promoted_object = campaign.storeAppInfo
    ? {
        application_id: campaign.storeAppInfo.applicationId,
        object_store_url: campaign.storeAppInfo.storeUrl,
      }
    : adset.promoted_object;

  const payload = {
    // campaign_id
    name: adset.name,
    // start_time is epoch time now
    start_time: Math.floor(Date.now() / 1000),
    daily_budget: adset.daily_budget,
    bid_strategy: adset.bid_strategy,
    billing_event: adset.billing_event,
    optimization_goal: adset.optimization_goal,
    targeting: convertTargetingToFacebookPayload(adset.targeting, campaign),
    promoted_object: promoted_object,
    attribution_spec: adset.attribution_spec,
    status: "ACTIVE",
    ads,
  };

  return payload;
};
export const convertTargetingToFacebookPayload = (targeting: any, campaign: any): any => {
  const newTargeting = {
    ...targeting,
    user_os: campaign.storeAppInfo.platform === "iOS" ? ["iOS_ver_14.0_and_above"] : ["Android"],
    geo_locations: {
      ...targeting.geo_locations,
      countries: [campaign.country.code.toUpperCase()],
    },
    targeting_automation: {
      advantage_audience: 0,
    },
    // targeting_optimization: 'none'
  };
  delete newTargeting.user_device;
  delete newTargeting.age_max;
  delete newTargeting.age_min;
  // delete newTargeting.flexible_spec;

  return newTargeting;
};

export const convertAdToFacebookPayload = (ad: any): any => {
  const payload = {
    // adset_id
    name: ad.name,
    creative: {
      need_replace_creative_id: ad.creative.id,
    },
    status: "ACTIVE",
  };

  return payload;
};
export const convertCreativeToFacebookPayload = (creative: any, campaign: any): any => {
  delete creative.degrees_of_freedom_spec.creative_features_spec.standard_enhancements;

  const payload = {
    need_replace_id: creative.id,
    name: creative.name,
    object_story_spec: creative.object_story_spec,
    asset_feed_spec: convertAssetFeedSpecToFacebookPayload(creative.asset_feed_spec, campaign),
    degrees_of_freedom_spec: creative.degrees_of_freedom_spec,
  };

  return payload;
};
export const convertAssetFeedSpecToFacebookPayload = (asset_feed_spec: any, campaign: any): any => {
  type PayloadType = {
    ad_formats: any;
    call_to_action_types: any;
    descriptions: any;
    link_urls: any;
    titles: any;
    bodies: any;
    asset_customization_rules: any;
    optimization_type: any;
    images?: any[];
    videos?: any[];
  };

  const link_urls = campaign.storeAppInfo
    ? asset_feed_spec.link_urls.map((link: any) => {
        delete link.deep_link;
        const newLink = {
          ...link,
          website_url: campaign.storeAppInfo.storeUrl,
          ...(campaign.storeAppInfo.deepLink && {
            deep_link: campaign.storeAppInfo.deepLink,
          }),
        };
        return newLink;
      })
    : asset_feed_spec.link_urls;

  const payload: PayloadType = {
    ad_formats: asset_feed_spec.ad_formats,
    call_to_action_types: asset_feed_spec.call_to_action_types,
    descriptions: asset_feed_spec.descriptions,
    link_urls: link_urls,
    titles: asset_feed_spec.titles,
    bodies: asset_feed_spec.bodies,
    asset_customization_rules: asset_feed_spec.asset_customization_rules,
    optimization_type: asset_feed_spec.optimization_type,
  };

  if (asset_feed_spec.images) {
    payload.images = asset_feed_spec.images;
  } else if (asset_feed_spec.videos) {
    payload.videos = asset_feed_spec.videos;
  }
  removeId(payload);

  return payload;
};

// Remove all key name id from any objects in payload
const removeId = (obj: any) => {
  for (const key in obj) {
    if (key === "id") {
      delete obj[key];
    } else if (typeof obj[key] === "object") {
      const excludeKeys = [
        "custom_audiences",
        "creatives",
        "excluded_custom_audiences",
        "flexible_spec",
      ];
      if (!excludeKeys.includes(key)) {
        removeId(obj[key]);
      }
    }
  }
};

const formatAdset = (fbAdset: any): any => {
  const newAdset = {
    ...fbAdset,
    ads: fbAdset.ads.map((ad: any) => formatAd(ad)),
  };

  /* delete newAdset.campaign;
  delete newAdset.campaign_id;
  delete newAdset.id;
  delete newAdset.created_time;
  delete newAdset.budget_remaining; */

  return newAdset;
};
const formatAd = (fbAd: any): any => {
  const newAd = {
    ...fbAd,
  };
  return newAd;
};

export const formatNameCampaign = (parts: string[]) => {
  const obj = {
    projectName: parts[0] ?? "",
    productCode: parts[1] ?? "",
    planCode: parts[2] ?? "",
    platform: parts[3] ?? "",
    campaignType: parts[4] ?? "",
    appCode: parts[5] ?? "",
    targetCode: parts[6] ?? "",
    date: parts[7] ?? "",
    isYoutube: parts[8] ?? "",
    country: parts[9] ?? "",
    isAppsflyer: parts[10] ?? "",
    note: parts[11] ?? "",
  };

  return obj as NameCampaignConfig;
};
export const truncateName = (name: string, length: number = 80) => {
  if (!name) return "";
  if (name.length > length) {
    return `${name.slice(0, length / 2 - 1)}...${name.slice(-length / 2 + 1)}`;
  } else return name;
};
export const joinNameCampaign = (objName: any, type: number) => {
  let name =
    objName.projectName +
    "|" +
    objName.productCode +
    "|" +
    objName.planCode +
    "|" +
    objName.platform +
    "|" +
    objName.campaignType +
    "|";
  if (type === 1) {
    return name;
  }
  // Ensure appCode is always 3 digits, padded with leading zeros if necessary
  /* const appCodePadded = objName.appCode?.toString().padStart(3, "0") ?? "";
  name += appCodePadded + "|"; */
  name += objName.appCode + "|";

  let name2 = objName.targetCode + "|" + objName.date + "|" + objName.isYoutube + "|";
  name2 += objName.country + "|" + objName.isAppsflyer;

  if (type === 2) {
    return name2;
  }
  if (type === 3) {
    return name + name2;
  }
  const name3 = "|" + objName.note;
  if (type === 4) {
    return objName.note;
  }
  return name + name2 + name3;
};

// write a function to convert a array or object camelcase to snake_case
export function convertCamelToSnake(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map((item) => convertCamelToSnake(item));
  } else if (typeof obj === "object") {
    const newObj: any = {};
    for (const key in obj) {
      const newKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
      newObj[newKey] = convertCamelToSnake(obj[key]);
    }
    return newObj;
  } else {
    return obj;
  }
}

export function randomString(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export const getRoleDisplayName = (role: string): string => {
  const roleDisplayNames: Record<string, string> = {
    operator: "Operator",
    approverL1: "Approver L1",
    approverL2: "Approver L2",
  };
  return roleDisplayNames[role] || role.charAt(0).toUpperCase() + role.slice(1);
};

export const getRoleOfUser = (userCode: string, workspace: WorkspaceConfig | undefined) => {
  if (!workspace) return "";
  const member = workspace.members.find((m) => m.userCode === userCode);
  return member ? member.role : "";
};

export const getCurrentDomain = (): string => {
  // Get current domain in a robust way
  const currentDomain = typeof window !== "undefined" ? window.location.hostname : "";

  // Extract main domain (handles localhost, IPs, and multi-level TLDs)
  const getMainDomain = (hostname: string) => {
    // Handle localhost and IP addresses
    if (hostname === "localhost" || /^[\d.]+$/.test(hostname)) {
      return hostname;
    }
    const parts = hostname.split(".");
    if (parts.length <= 2) return hostname;
    // Handle common multi-level TLDs (e.g., .co.uk, .com.vn)
    const multiLevelTlds = ["com.vn"];
    const lastTwo = parts.slice(-2).join(".");
    if (multiLevelTlds.some((tld) => lastTwo.endsWith(tld))) {
      return parts.slice(-3).join(".");
    }
    return lastTwo;
  };
  return getMainDomain(currentDomain);
};

export function fireworks() {
  const duration = 3 * 1000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 99 };

  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

  const interval = window.setInterval(() => {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
    });
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
    });
  }, 250);
}

export function getGameNameByCode(games: GameConfig[], appNameID: string | null): string {
  if (!appNameID) return "";
  return games.find((game) => game.appNameID === appNameID)?.appName || "";
}

export const truncateText = (text: string, maxLen: number): string => {
  if (!text) return "";
  return text.length > maxLen ? text.substring(0, maxLen) + "..." : text;
};

// Helper function to generate smart pagination range
export function generatePaginationRange(
  currentPage: number,
  totalPages: number,
  maxVisible: number = 7,
): (number | string)[] {
  // If total pages is less than or equal to maxVisible, show all pages
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const sideWidth = Math.floor((maxVisible - 3) / 2); // Pages on each side of current page
  const leftRange = Math.max(1, currentPage - sideWidth);
  const rightRange = Math.min(totalPages, currentPage + sideWidth);

  const range: (number | string)[] = [];

  // Always include first page
  if (leftRange > 1) {
    range.push(1);
    if (leftRange > 2) {
      range.push("ellipsis-start");
    }
  }

  // Add pages around current page
  for (let i = leftRange; i <= rightRange; i++) {
    range.push(i);
  }

  // Always include last page
  if (rightRange < totalPages) {
    if (rightRange < totalPages - 1) {
      range.push("ellipsis-end");
    }
    range.push(totalPages);
  }

  return range;
}

export const validSavedAudiences = (audience: any, dataConfig: any) => {
  if (!audience.active) {
    return { valid: false, message: "" }; // Inactive audiences are not valid
  }

  const selectedCountries = dataConfig?.countries ?? [];
  if (selectedCountries.length === 0) {
    return { valid: true, message: "" }; // If no countries are selected, all audiences are valid
  }
  const listCountries = Array.from(
    new Set(selectedCountries.map((country: any) => country.code)),
  ) as string[];

  if (audience.targeting) {
    let uniqueAudienceCountries: string[] = [];
    if (audience.targeting.geo_locations && audience.targeting.geo_locations.countries) {
      // make audienceCountries unique
      uniqueAudienceCountries = Array.from(
        new Set(audience.targeting.geo_locations.countries),
      ) as string[];
    }
    if (audience.targeting.geo_locations && audience.targeting.geo_locations.regions) {
      const audienceCountries = audience.targeting.geo_locations.regions.map(
        (region: any) => region.country,
      );
      uniqueAudienceCountries = Array.from(new Set(audienceCountries)) as string[];
    }
    if (audience.targeting.geo_locations && audience.targeting.geo_locations.cities) {
      const audienceCountries = audience.targeting.geo_locations.cities.map(
        (city: any) => city.country,
      );
      uniqueAudienceCountries = Array.from(new Set(audienceCountries)) as string[];
    }
    if (audience.targeting.geo_locations && audience.targeting.geo_locations.medium_geo_areas) {
      const audienceCountries = audience.targeting.geo_locations.medium_geo_areas.map(
        (area: any) => area.country,
      );
      uniqueAudienceCountries = Array.from(new Set(audienceCountries)) as string[];
    }
    if (uniqueAudienceCountries.length > 0) {
      // Check if any of the selected countries are in the audience countries
      // Check if listCountries exactly matches audienceCountries
      const hasMatchingCountry =
        listCountries.length === uniqueAudienceCountries.length &&
        listCountries.every((country: string) => uniqueAudienceCountries.includes(country)) &&
        uniqueAudienceCountries.every((country: string) => listCountries.includes(country));

      if (hasMatchingCountry) {
        return { valid: true, message: "" };
      } else {
        return { valid: false, message: "No matching countries" };
      }
    }
  }
  return { valid: true, message: "" };
};

export function isArrayEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((val, index) => val === sortedB[index]);
}

export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function convertKeysToSnakeCase<T>(input: T): any {
  if (Array.isArray(input)) {
    return input.map(convertKeysToSnakeCase);
  } else if (input !== null && typeof input === "object") {
    return Object.fromEntries(
      Object.entries(input).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value),
      ]),
    );
  }
  return input;
}

export function formatGoogleStatus(status: string | null): string {
  if (!status) return "";
  status = status.toLowerCase();
  status = status.charAt(0).toUpperCase() + status.slice(1);
  status = status.replaceAll("_", " ").replaceAll(",", ", ");
  return status;
}

export function formatNumberToBillableUnit(
  value: string | number,
  billableUnitMicros: number,
): string {
  if (value === "" || value === null || value === undefined) {
    return "";
  }
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(numValue) || billableUnitMicros <= 0) {
    return "";
  }
  const valueInMicros = Math.round(numValue * 1000000);
  const roundedMicros = Math.floor(valueInMicros / billableUnitMicros) * billableUnitMicros;
  const roundedValue = roundedMicros / 1000000;
  console.log(roundedValue, value, valueInMicros);
  if (Number(roundedValue) === Number(value)) {
    return value.toString();
  }
  const formattedValue = roundedValue.toString();
  return formattedValue;
}

export function capitalizeFirstLetter(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return function (...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
      timeoutId = null;
    }, delay);
  };
}

export function getAuthToken(): string {
  const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;
  const accessToken = document.cookie.replace(
    new RegExp(`(?:^|.*;\\s*)${access_token_name}\\s*=\\s*([^;]*).*$|^.*$`),
    "$1",
  );

  // If not found, return empty string
  return accessToken || "";
}

// Utility function to validate if a blob URL is still accessible
export const validateBlobUrl = async (url: string): Promise<boolean> => {
  try {
    // For blob URLs, we can't use HEAD method - use GET with a small range or just try to fetch
    const response = await fetch(url);
    return response.ok;
  } catch (error) {
    return false;
  }
};

// Utility function to convert image URL to base64
export const imageUrlToBase64 = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!url || url.trim().length === 0) {
      reject(new Error("Empty or invalid URL provided"));
      return;
    }

    // For blob URLs, we can directly convert them
    if (url.startsWith("https:")) {
      resolve("");
    } else if (url.startsWith("blob:")) {
      // console.log(`Converting blob URL: ${url}`);
      fetch(url)
        .then((response) => {
          console.log(`Fetch response status: ${response.status}`);
          if (!response.ok) {
            throw new Error(`Failed to fetch blob: ${response.status} ${response.statusText}`);
          }
          return response.blob();
        })
        .then((blob) => {
          // console.log(`Blob received: type=${blob.type}, size=${blob.size}`);
          if (!blob.type.startsWith("image/")) {
            throw new Error(`Invalid image type: ${blob.type}`);
          }

          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            // console.log(`FileReader result: ${result ? result.substring(0, 50) + '...' : 'null'}`);
            if (result && result.startsWith("data:image/")) {
              resolve(result);
            } else {
              reject(new Error("Failed to convert blob to base64"));
            }
          };
          reader.onerror = (error) => {
            console.error("FileReader error:", error);
            reject(new Error("FileReader error"));
          };
          reader.readAsDataURL(blob);
        })
        .catch((error) => {
          console.error("Blob conversion error:", error);
          reject(error);
        });
    } else {
      // For external URLs, create a canvas to convert to base64
      const img = new Image();
      img.crossOrigin = "anonymous";

      const timeout = setTimeout(() => {
        reject(new Error("Image load timeout"));
      }, 10000); // 10 second timeout

      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }

          // Set canvas size to image size
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;

          // Draw image to canvas
          ctx.drawImage(img, 0, 0);

          // Convert to base64
          const base64 = canvas.toDataURL("image/png", 0.9);
          if (base64 && base64.startsWith("data:image/")) {
            resolve(base64);
          } else {
            reject(new Error("Failed to convert canvas to base64"));
          }
        } catch (error) {
          reject(new Error(`Canvas conversion error: ${error}`));
        }
      };

      img.onerror = () => {
        clearTimeout(timeout);
        // Try again without CORS for localhost development if the first attempt fails
        if (img.crossOrigin === "anonymous") {
          console.warn(`CORS failed for ${url}, retrying without CORS...`);
          const imgFallback = new Image();
          imgFallback.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              const ctx = canvas.getContext("2d");
              if (!ctx) {
                reject(new Error("Failed to get canvas context"));
                return;
              }

              // Set canvas size to image size
              canvas.width = imgFallback.naturalWidth || imgFallback.width;
              canvas.height = imgFallback.naturalHeight || imgFallback.height;

              // Draw image to canvas
              ctx.drawImage(imgFallback, 0, 0);

              // Convert to base64
              const base64 = canvas.toDataURL("image/png", 0.9);
              if (base64 && base64.startsWith("data:image/")) {
                resolve(base64);
              } else {
                reject(new Error("Failed to convert canvas to base64 (fallback)"));
              }
            } catch (error) {
              reject(new Error(`Canvas conversion error (fallback): ${error}`));
            }
          };
          imgFallback.onerror = () => {
            reject(new Error("Failed to load image - both CORS and non-CORS attempts failed"));
          };
          imgFallback.src = url;
        } else {
          reject(new Error("Failed to load image - check URL and CORS settings"));
        }
      };

      img.src = url;
    }
  });
};
