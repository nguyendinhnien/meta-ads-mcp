export const BuildVersionConst = "1.2";

export const FeaturesBuildConst = {
  "1.1": {
    approvalWorkflowDetail: true,
    approvalWorkflowProgress: false,
    approvalWorkflowHistory: false,
    cloneWorkflow: false,
    libraryShared: false,
    checkPermissionAppPage: false,
  },
  "1.2": {
    approvalWorkflowDetail: true,
    approvalWorkflowProgress: true,
    approvalWorkflowHistory: true,
    cloneWorkflow: true,
    libraryShared: true,
    checkPermissionAppPage: true,
  },
  "1.2": {
    approvalWorkflowDetail: true,
    approvalWorkflowProgress: false,
  },
};

export const FeaturesConst = FeaturesBuildConst[BuildVersionConst];
