

export type UserConfig = {
  userCode: string;
  fullName: string;
  username: string;
  avatar: string;
  email: string;
  uId: number;
  permission: object;
  manageAdAccounts: Array<{name:string;id:string}>;
};

export type TaskConfig = {
  title: string;
  displayName: string;
  avatar: string;
  date_str: string;
};

export type CampaignConfig = {
  campaignCode: string;
  campaignPlatformId: string;
  campaignName: string;
  delivery: string; // unknown
  bidStrategy: string; // unknown
  budget: number; // unknown
  reach: number; // unknown
  budgetRemain: number;
  status: number;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
  adAccountId: string;
  adAccount: AdAccountConfig;
};
export type AdAccountConfig = {
  adAccountCode: string;
  adAccountId: string;
  adAccountName: string;
  adAccountType: string;
  isActive: boolean;
};