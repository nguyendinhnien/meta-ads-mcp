
export type UserConfig = {
  username: string;
  displayName: string;
  avatar: string;
  uId: number;
  inGameUId: number;
  social: string;
  // sessionKey: string;
  gold: number;
  g: number;
  gameValid: boolean;
};

export type TaskConfig = {
  title: string;
  displayName: string;
  avatar: string;
  date_str: string;
};