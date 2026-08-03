import { supabase } from '../lib/supabaseClient';
import IconInstagram from '../assets/icons/ic_instagram_stroke.svg';
import IconTiktok from '../assets/icons/ic_tiktok_stroke.svg';
import IconTwitter from '../assets/icons/ic_twitter_stroke.svg';
import IconThreads from '../assets/icons/ic_threads_stroke.svg';
import IconYoutube from '../assets/icons/ic_youtube_filled.svg';
import IconMail from '../assets/icons/ic_mail_stroke.svg';
import IconLink from '../assets/icons/ic_link_small.svg';

export type Platform = {
  id: string;
  platformName: string;
  platformLogo: string;
  platformLogoKey: string;
};

type PlatformRow = {
  id: string;
  platform_name: string;
  platform_logo: string;
};

export const PLATFORM_LOGOS: Record<string, string> = {
  instagram: IconInstagram,
  tiktok: IconTiktok,
  x: IconTwitter,
  twitter: IconTwitter,
  threads: IconThreads,
  youtube: IconYoutube,
  facebook: IconLink,
  website: IconLink,
  link: IconLink,
  chzzk: IconLink,
  soop: IconLink,
  spotify: IconLink,
  'apple-music': IconLink,
  soundcloud: IconLink,
  email: IconMail,
};

export const resolvePlatformLogo = (value?: string | null): string => {
  if (!value) return IconLink;
  return PLATFORM_LOGOS[value] ?? (value.startsWith('http') || value.startsWith('/') ? value : IconLink);
};

const FALLBACK_PLATFORMS: PlatformRow[] = [
  { id: '00000000-0000-4000-8000-000000000001', platform_name: '인스타그램', platform_logo: 'instagram' },
  { id: '00000000-0000-4000-8000-000000000002', platform_name: '틱톡', platform_logo: 'tiktok' },
  { id: '00000000-0000-4000-8000-000000000003', platform_name: '유튜브', platform_logo: 'youtube' },
  { id: '00000000-0000-4000-8000-000000000004', platform_name: '스레드', platform_logo: 'threads' },
  { id: '00000000-0000-4000-8000-000000000005', platform_name: '페이스북', platform_logo: 'facebook' },
  { id: '00000000-0000-4000-8000-000000000006', platform_name: 'X', platform_logo: 'x' },
  { id: '00000000-0000-4000-8000-000000000011', platform_name: '웹사이트', platform_logo: 'website' },
  { id: '00000000-0000-4000-8000-000000000012', platform_name: '치지직', platform_logo: 'chzzk' },
  { id: '00000000-0000-4000-8000-000000000013', platform_name: '숲', platform_logo: 'soop' },
  { id: '00000000-0000-4000-8000-000000000014', platform_name: '스포티파이', platform_logo: 'spotify' },
  { id: '00000000-0000-4000-8000-000000000008', platform_name: 'Apple Music', platform_logo: 'apple-music' },
  { id: '00000000-0000-4000-8000-000000000009', platform_name: '사운드클라우드', platform_logo: 'soundcloud' },
];

const mapPlatform = (row: PlatformRow): Platform => ({
  id: row.id,
  platformName: row.platform_name,
  platformLogo: resolvePlatformLogo(row.platform_logo),
  platformLogoKey: row.platform_logo,
});

export const DEFAULT_PLATFORMS = FALLBACK_PLATFORMS.map(mapPlatform);

const isMissingConflictTargetError = (error?: { code?: string; message?: string } | null) =>
  error?.code === '42P10' || error?.message?.includes('no unique or exclusion constraint');

const isPlatformLinkSchemaUnavailableError = (error?: { code?: string } | null) =>
  error?.code === 'PGRST204' ||
  error?.code === '42703' ||
  error?.code === '42P01' ||
  error?.code === '23502';

export async function getPlatforms(): Promise<Platform[]> {
  const { data, error } = await supabase
    .from('platforms')
    .select('id, platform_name, platform_logo')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .returns<PlatformRow[]>();

  if (error) {
    // The fallback keeps local previews usable until the platforms migration is applied.
    console.warn(`Failed to fetch platforms: ${error.message}`);
    return DEFAULT_PLATFORMS;
  }

  return data?.length ? data.map(mapPlatform) : DEFAULT_PLATFORMS;
}

export async function saveOnboardingPlatformLinks(
  userId: string,
  links: Array<{ platformId: string; url: string }>
) {
  if (links.length === 0) return;

  const { error } = await supabase.from('profile_links').upsert(
    links.map((link) => ({
      user_id: userId,
      platform_id: link.platformId,
      url: link.url.trim(),
      is_active: true,
    })),
    { onConflict: 'user_id,platform_id' }
  );

  if (error) {
    if (isMissingConflictTargetError(error)) {
      await Promise.all(
        links.map(async (link) => {
          const url = link.url.trim();
          const { data: existing, error: findError } = await supabase
            .from('profile_links')
            .select('id')
            .eq('user_id', userId)
            .eq('platform_id', link.platformId)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle<{ id: string }>();

          if (findError) {
            throw new Error(`Failed to find onboarding link: ${findError.message}`);
          }

          if (existing) {
            const { error: updateError } = await supabase
              .from('profile_links')
              .update({ url, is_active: true })
              .eq('id', existing.id);

            if (updateError) {
              throw new Error(`Failed to update onboarding link: ${updateError.message}`);
            }
            return;
          }

          const { error: insertError } = await supabase.from('profile_links').insert({
            user_id: userId,
            platform_id: link.platformId,
            url,
            is_active: true,
          });

          if (insertError) {
            if (isPlatformLinkSchemaUnavailableError(insertError)) {
              console.warn('Platform links are not persisted until the platforms migration is applied.');
              return;
            }
            throw new Error(`Failed to save onboarding link: ${insertError.message}`);
          }
        })
      );
      return;
    }

    if (isPlatformLinkSchemaUnavailableError(error)) {
      console.warn('Platform links are not persisted until the platforms migration is applied.');
      return;
    }
    throw new Error(`Failed to save onboarding links: ${error.message}`);
  }
}
