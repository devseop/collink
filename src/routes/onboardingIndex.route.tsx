import { createRoute, redirect } from '@tanstack/react-router';
import onboardingRoute from './onboarding.route';

const onboardingIndexRoute = createRoute({
  path: '/',
  getParentRoute: () => onboardingRoute,
  beforeLoad: () => {
    throw redirect({
      to: '/onboarding/$step',
      params: { step: 'link' },
      replace: true,
    });
  },
});

export default onboardingIndexRoute;
