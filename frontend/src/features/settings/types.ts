export interface BasicUserInfo {
  id?: number;
  email: string;
  nickname: string;
  createdAt?: string;
}

export interface PasswordChangePayload {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirm: string;
}

export interface UserSettings {
  pushEnabled: boolean;
  communityAlertEnabled: boolean;
  portfolioAlertEnabled: boolean;
  soundEnabled: boolean;
}

export type UserSettingsPatch = Partial<UserSettings>;