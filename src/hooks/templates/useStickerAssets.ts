import { useQuery } from '@tanstack/react-query';
import { getStickerAssets } from '../../api/stickerAssetAPI';

export function useStickerAssets() {
  return useQuery({
    queryKey: ['stickerAssets'],
    queryFn: getStickerAssets,
    staleTime: 1000 * 60 * 5,
  });
}
