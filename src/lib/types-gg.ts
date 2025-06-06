export interface CampaignGeneralData {
  fullCampaignName: string;
  packageName: string;
  dailyBudget: number;
  targetCPA: number;
  status: string; //"PAUSED" | "ENABLED";
  locations: {
    positives: string[];
    negatives: string[];
  };
  languages: {
    positives: string[];
    negatives: string[];
  };
}

export interface AdGroupData {
  adGroupName: string;
  headlines: string[];
  descriptions: string[];
}