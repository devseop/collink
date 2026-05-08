import { supabase } from '../lib/supabaseClient';

export type BackgroundTexture = {
  id: string;
  name: string;
  imageUrl: string;
};

type BackgroundTextureRow = {
  id: string;
  name: string;
  image_url: string;
};

export async function getBackgroundTextures(): Promise<BackgroundTexture[]> {
  const { data, error } = await supabase
    .from('background_textures')
    .select('id, name, image_url')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`배경 텍스처 조회 실패: ${error.message}`);
  }

  return ((data ?? []) as BackgroundTextureRow[]).map((texture) => ({
    id: texture.id,
    name: texture.name,
    imageUrl: texture.image_url,
  }));
}
