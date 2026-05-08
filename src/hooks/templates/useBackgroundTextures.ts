import { useQuery } from '@tanstack/react-query';
import { getBackgroundTextures } from '../../api/backgroundTextureAPI';

export function useBackgroundTextures() {
  return useQuery({
    queryKey: ['backgroundTextures'],
    queryFn: getBackgroundTextures,
    staleTime: 1000 * 60 * 5,
  });
}
