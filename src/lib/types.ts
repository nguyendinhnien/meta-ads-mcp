

export type UserConfig = {
  userCode: string;
  fullName: string;
  username: string;
  avatar: string;
  email: string;
  uId: number;
  permission: object;
  manageAdAccounts: Array<string>;
};

export type TaskConfig = {
  title: string;
  displayName: string;
  avatar: string;
  date_str: string;
};