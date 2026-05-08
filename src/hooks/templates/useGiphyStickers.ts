import { useInfiniteQuery } from '@tanstack/react-query';
import { getGiphyStickers } from '../../api/giphyAPI';

export function useGiphyStickers(query: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ['giphyStickers', query],
    queryFn: ({ pageParam }) => getGiphyStickers(query, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled,
    staleTime: 1000 * 60 * 3,
  });
}
