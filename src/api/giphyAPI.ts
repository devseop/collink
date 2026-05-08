const GIPHY_API_BASE_URL = 'https://api.giphy.com/v1/stickers';
const GIPHY_RESULT_LIMIT = 24;
const GIPHY_RATING = 'g';

export type GiphySticker = {
  id: string;
  title: string;
  imageUrl: string;
};

type GiphyImage = {
  url?: string;
};

type GiphyApiItem = {
  id: string;
  title?: string;
  images?: {
    fixed_width_small?: GiphyImage;
    fixed_height_small?: GiphyImage;
    downsized_medium?: GiphyImage;
    original?: GiphyImage;
  };
};

type GiphyApiResponse = {
  data?: GiphyApiItem[];
  pagination?: {
    total_count?: number;
    count?: number;
    offset?: number;
  };
};

const getGiphyApiKey = () => import.meta.env.VITE_GIPHY_API_KEY as string | undefined;

const mapGiphySticker = (item: GiphyApiItem): GiphySticker | null => {
  const imageUrl =
    item.images?.fixed_width_small?.url ??
    item.images?.fixed_height_small?.url ??
    item.images?.downsized_medium?.url ??
    item.images?.original?.url;

  if (!imageUrl) return null;

  return {
    id: item.id,
    title: item.title || 'GIPHY sticker',
    imageUrl,
  };
};

export type GiphyStickerPage = {
  stickers: GiphySticker[];
  nextOffset: number | null;
};

export async function getGiphyStickers(query: string, offset = 0): Promise<GiphyStickerPage> {
  const apiKey = getGiphyApiKey();
  if (!apiKey) {
    throw new Error('GIPHY API key가 설정되어 있지 않습니다.');
  }

  const endpoint = query.trim() ? 'search' : 'trending';
  const params = new URLSearchParams({
    api_key: apiKey,
    limit: String(GIPHY_RESULT_LIMIT),
    offset: String(offset),
    rating: GIPHY_RATING,
  });

  if (query.trim()) {
    params.set('q', query.trim());
  }

  const response = await fetch(`${GIPHY_API_BASE_URL}/${endpoint}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`GIPHY 조회 실패: ${response.status}`);
  }

  const result = (await response.json()) as GiphyApiResponse;
  const stickers = (result.data ?? []).map(mapGiphySticker).filter((item): item is GiphySticker => Boolean(item));
  const pagination = result.pagination;
  const nextOffset = (pagination?.offset ?? offset) + (pagination?.count ?? stickers.length);
  const totalCount = pagination?.total_count ?? nextOffset;

  return {
    stickers,
    nextOffset: nextOffset < totalCount ? nextOffset : null,
  };
}
