export const BuildVersionConst = "2.1";

type FeatureFlags = {
  approvalWorkflowDetail: boolean;
  approvalWorkflowProgress: boolean;
  approvalWorkflowHistory: boolean;
  cloneWorkflow: boolean;
  libraryShared: boolean;
  checkPermissionAppPage: boolean;
  retryQueueGroup: boolean;
  workspaceUsers: boolean;
  onOffAdset: boolean;
  advantageCreative: boolean;
  aiAnalysisCampaign: boolean;
  creatorMachine: boolean;
  adminExport: boolean;
  campaignAEO: boolean;
  dashboard: boolean;
  budgetManage: boolean;
  agent: boolean;
};

type BuildVersion = string;

const defaultFeatures: FeatureFlags = {
  approvalWorkflowDetail: true,
  approvalWorkflowProgress: true,
  approvalWorkflowHistory: true,
  cloneWorkflow: true,
  libraryShared: true,
  checkPermissionAppPage: true,
  retryQueueGroup: true,
  workspaceUsers: true,
  onOffAdset: true,
  advantageCreative: true,
  aiAnalysisCampaign: true,
  creatorMachine: false,
  adminExport: false,
  campaignAEO: false,
  dashboard: false,
  budgetManage: false,
  agent: false,
};

export const FeaturesBuildConst: Record<BuildVersion, FeatureFlags> = {
  "1.1": {
    ...defaultFeatures,
    approvalWorkflowProgress: false,
    approvalWorkflowHistory: false,
    cloneWorkflow: false,
    libraryShared: false,
    checkPermissionAppPage: false,
    retryQueueGroup: false,
    workspaceUsers: false,
    onOffAdset: false,
    advantageCreative: false,
  },
  "1.2": {
    ...defaultFeatures,
    workspaceUsers: false,
    advantageCreative: false,
  },
  "1.3": {
    ...defaultFeatures,
  },
  "1.5": {
    ...defaultFeatures,
  },
  "1.6": {
    ...defaultFeatures,
  },
  "1.6.1": {
    ...defaultFeatures,
    campaignAEO: true,
  },
  "1.7": {
    ...defaultFeatures,
    creatorMachine: true,
    adminExport: true,
  },
  "1.8": {
    ...defaultFeatures,
    agent: true,
  },
  "2.1": {
    ...defaultFeatures,
    campaignAEO: true,
    dashboard: true,
    budgetManage: true,
  },
  "2.2": {
    ...defaultFeatures,
    campaignAEO: true,
    budgetManage: true,
  },
};

export const FeaturesConst =
  process.env.NEXT_PUBLIC_ENVIRONMENT === "dev" || process.env.NEXT_PUBLIC_ENVIRONMENT === "local"
    ? Object.values(FeaturesBuildConst).reduce(
        (acc, features) => ({
          ...acc,
          ...Object.keys(features).reduce(
            (featureAcc, key) => ({ ...featureAcc, [key]: true }),
            {},
          ),
        }),
        {} as FeatureFlags,
      )
    : FeaturesBuildConst[BuildVersionConst];
