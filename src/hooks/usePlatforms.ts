import { useQuery } from '@tanstack/react-query';
import { DEFAULT_PLATFORMS, getPlatforms } from '../api/platformAPI';

export function usePlatforms() {
  return useQuery({
    queryKey: ['platforms'],
    queryFn: getPlatforms,
    placeholderData: DEFAULT_PLATFORMS,
    staleTime: 1000 * 60 * 30,
  });
}
