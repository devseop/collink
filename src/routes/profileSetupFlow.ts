import type { ProfileRecord } from '../api/profileAPI';

export type ProfileSetupStep = 'onboarding' | 'username' | 'profile';

export const getProfileSetupStep = (profile: ProfileRecord): ProfileSetupStep => {
  if (profile.isUserVisited !== true) {
    return 'onboarding';
  }

  if (!profile.username?.trim()) {
    return 'username';
  }

  return 'profile';
};
