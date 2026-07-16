import { Outlet, createRoute, redirect } from '@tanstack/react-router';
import rootRoute from './root';
import { createProfile, getProfile, updateIsUserVisited } from '../api/profileAPI';
import { supabase } from '../lib/supabaseClient';
import { getCurrentHostname, isAuthBypassEnabled } from '../utils/authBypass';

const onboardingRoute = createRoute({
  path: 'onboarding',
  getParentRoute: () => rootRoute,
  beforeLoad: async () => {
    if (isAuthBypassEnabled(getCurrentHostname())) {
      return;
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

    if (profile.isUserVisited !== true) {
      await updateIsUserVisited(session.user.id, true);
    }
  },
  component: () => <Outlet />,
});

export default onboardingRoute;
