export interface PlayerProfile {
  uid: string | number;
  nickname: string;
  level: number | string;
  region: string;
  likes?: number | string;
  rank?: string;
  csRank?: string;
  guildName?: string;
  [key: string]: any;
}

export interface CheckResult {
  ok: boolean;
  profile?: PlayerProfile;
  error?: string;
  errorCode?: string;
  title?: string;
  message?: string;
  featureDisabled?: boolean;
}

export interface UserHistoryItem {
  uid: string;
  nickname: string;
  level: string | number;
  region: string;
  timestamp: string;
}

export interface BotUser {
  userId: number;
  username?: string;
  firstName?: string;
  joinedAt: string;
  lastActive: string;
}
