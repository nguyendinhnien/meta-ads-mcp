export const BuildVersionConst = "1.2";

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
};

type BuildVersion = "1.1" | "1.2" | "1.3";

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
  },
  "1.2": {
    ...defaultFeatures,
    workspaceUsers: false,
  },
  "1.3": {
    ...defaultFeatures,
  },
  "1.2": {
    approvalWorkflowDetail: true,
    approvalWorkflowProgress: false,
  },
};

export const FeaturesConst = FeaturesBuildConst[BuildVersionConst];
