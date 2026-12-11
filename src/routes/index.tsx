import { createRoute, redirect } from '@tanstack/react-router';
import rootRoute from './root';
import { supabase } from '../lib/supabaseClient';
import { createProfile, getProfile, updateIsUserVisited } from '../api/profileAPI';
import { getProfileSetupStep } from './profileSetupFlow';
import { getCurrentHostname, isAuthBypassEnabled, previewUser } from '../utils/authBypass';

const indexRoute = createRoute({
  path: '/',
  getParentRoute: () => rootRoute,
  beforeLoad: async () => {
    if (isAuthBypassEnabled(getCurrentHostname())) {
      throw redirect({
        to: '/users/$userId/profile',
        params: { userId: previewUser.id },
        replace: true,
        search: { toast: undefined },
      });
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      throw redirect({
        to: '/signUp',
        replace: true,
      });
    }

    let profile = await getProfile(session.user.id);

    if (!profile) {
      profile = await createProfile(session.user.id);
    }

    const setupStep = getProfileSetupStep(profile);

    if (setupStep === 'onboarding') {
      await updateIsUserVisited(session.user.id, true);
      throw redirect({
        to: '/onboarding/$step',
        params: { step: 'link' },
        replace: true,
      });
    }

    if (setupStep === 'username') {
      throw redirect({
        to: '/users/$userId/setUsername',
        params: { userId: session.user.id },
        replace: true,
      });
    }

    throw redirect({
      to: '/users/$userId/profile',
      params: { userId: session.user.id },
      replace: true,
      search: { toast: undefined },
    });
  },
});

export default indexRoute;
