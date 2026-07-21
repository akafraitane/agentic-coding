export const themes = ['light', 'dark', 'system'] as const;
export const languages = ['en', 'fr', 'es'] as const;

export type Theme = (typeof themes)[number];
export type Language = (typeof languages)[number];

export interface PreferenceValues {
  theme: Theme;
  language: Language;
  notifications: boolean;
}

export interface UserPreferences extends PreferenceValues {
  userId: string;
  updatedAt: string;
}

export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

export function createUserPreferences(
  userId: string,
  values: PreferenceValues,
  clock: Clock,
): UserPreferences {
  return {
    userId,
    ...values,
    updatedAt: clock().toISOString(),
  };
}
