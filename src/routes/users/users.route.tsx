
import { createRoute, Outlet } from '@tanstack/react-router';

import rootRoute from '../root';

const usersRoute = createRoute({
  path: 'users',
  getParentRoute: () => rootRoute,
  component: () => {
    return (
      <div className="flex h-full flex-col overflow-y-auto p-4 scrollbar-none">
        <Outlet />
      </div>
    );
  }
});

export default usersRoute;
