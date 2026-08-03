import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Platform } from '../api/platformAPI';
import type { DefaultTemplate } from '../types/templates';

type OnboardingState = {
  username: string;
  selectedTemplate: DefaultTemplate | null;
  selectedPlatforms: Platform[];
  platformLinks: Record<string, string>;
  displayName: string;
  bio: string;
  setUsername: (username: string) => void;
  setSelectedTemplate: (template: DefaultTemplate | null) => void;
  togglePlatform: (platform: Platform) => void;
  setPlatformLink: (platformId: string, url: string) => void;
  setProfileInfo: (displayName: string, bio: string) => void;
  reset: () => void;
};

const initialState = {
  username: '',
  selectedTemplate: null,
  selectedPlatforms: [] as Platform[],
  platformLinks: {} as Record<string, string>,
  displayName: '',
  bio: '',
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...initialState,
      setUsername: (username) => set({ username }),
      setSelectedTemplate: (selectedTemplate) => set({ selectedTemplate }),
      togglePlatform: (platform) =>
        set((state) => {
          const exists = state.selectedPlatforms.some((item) => item.id === platform.id);
          if (!exists && state.selectedPlatforms.length >= 5) {
            return state;
          }
          return {
            selectedPlatforms: exists
              ? state.selectedPlatforms.filter((item) => item.id !== platform.id)
              : [...state.selectedPlatforms, platform],
          };
        }),
      setPlatformLink: (platformId, url) =>
        set((state) => ({ platformLinks: { ...state.platformLinks, [platformId]: url } })),
      setProfileInfo: (displayName, bio) => set({ displayName, bio }),
      reset: () => set(initialState),
    }),
    {
      name: 'linkku-onboarding-draft',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
