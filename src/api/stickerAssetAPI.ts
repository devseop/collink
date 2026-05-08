import { supabase } from '../lib/supabaseClient';

export type StickerAsset = {
  id: string;
  name: string;
  imageUrl: string;
  category: string | null;
};

type StickerAssetRow = {
  id: string;
  name: string;
  image_url: string;
  category: string | null;
};

export async function getStickerAssets(): Promise<StickerAsset[]> {
  const { data, error } = await supabase
    .from('sticker_assets')
    .select('id, name, image_url, category')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`스티커 조회 실패: ${error.message}`);
  }

  return ((data ?? []) as StickerAssetRow[]).map((asset) => ({
    id: asset.id,
    name: asset.name,
    imageUrl: asset.image_url,
    category: asset.category,
  }));
}
