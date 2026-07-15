import type { ProfileRecord } from '../api/profileAPI';

export type ProfileSetupStep = 'onboarding' | 'profile';

export const getProfileSetupStep = (profile: ProfileRecord): ProfileSetupStep => {
  if (profile.isUserVisited !== true) {
    return 'onboarding';
  }

  return 'profile';
};
