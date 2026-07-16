import { supabase } from '../lib/supabaseClient';
import { resolvePlatformLogo } from './platformAPI';

export type ProfileLinkType = 'instagram' | 'youtube' | 'tiktok' | 'twitter' | 'email';

export type ProfileLinkPlatform = {
  id?: string;
  platformName: string;
  platformLogo: string;
  platformLogoKey?: string;
};

export type ProfileLink = {
  id: string;
  userId: string;
  type?: ProfileLinkType;
  platformId?: string;
  platformKey: string;
  platformName: string;
  platformLogo: string;
  platformLogoKey?: string;
  url: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type ProfileLinkRow = {
  id: string;
  user_id: string;
  type: ProfileLinkType | null;
  platform_id: string | null;
  platforms:
    | {
        id: string;
        platform_name: string;
        platform_logo: string;
      }
    | Array<{
        id: string;
        platform_name: string;
        platform_logo: string;
      }>
    | null;
  url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

const LEGACY_PLATFORM_META: Record<ProfileLinkType, { platformName: string; platformLogoKey: string }> = {
  instagram: { platformName: '인스타그램', platformLogoKey: 'instagram' },
  youtube: { platformName: '유튜브', platformLogoKey: 'youtube' },
  tiktok: { platformName: '틱톡', platformLogoKey: 'tiktok' },
  twitter: { platformName: 'X', platformLogoKey: 'twitter' },
  email: { platformName: '이메일', platformLogoKey: 'email' },
};

const PROFILE_LINK_SELECT =
  'id, user_id, type, platform_id, url, is_active, created_at, updated_at, platforms(id, platform_name, platform_logo)';

const isMissingConflictTargetError = (error?: { code?: string; message?: string } | null) =>
  error?.code === '42P10' || error?.message?.includes('no unique or exclusion constraint');

const mapProfileLink = (row: ProfileLinkRow): ProfileLink => {
  const legacyMeta = row.type ? LEGACY_PLATFORM_META[row.type] : null;
  const platformRecord = Array.isArray(row.platforms) ? row.platforms[0] : row.platforms;
  const platformName = platformRecord?.platform_name ?? legacyMeta?.platformName ?? '링크';
  const platformLogoKey = platformRecord?.platform_logo ?? legacyMeta?.platformLogoKey;

  return {
    id: row.id,
    userId: row.user_id,
    type: row.type ?? undefined,
    platformId: row.platform_id ?? undefined,
    platformKey: row.platform_id ?? row.type ?? row.id,
    platformName,
    platformLogo: resolvePlatformLogo(platformLogoKey),
    platformLogoKey,
    url: row.url,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export async function getProfileLinksByUserId(userId: string): Promise<ProfileLink[]> {
  const { data, error } = await supabase
    .from('profile_links')
    .select(PROFILE_LINK_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .returns<ProfileLinkRow[]>();

  if (error) {
    throw new Error(`Failed to fetch profile links: ${error.message}`);
  }

  return (data ?? []).map(mapProfileLink);
}

export async function updateProfileLinkActive(id: string, isActive: boolean): Promise<ProfileLink> {
  const { data, error } = await supabase
    .from('profile_links')
    .update({ is_active: isActive })
    .eq('id', id)
    .select(PROFILE_LINK_SELECT)
    .single<ProfileLinkRow>();

  if (error || !data) {
    throw new Error(`Failed to update profile link: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileLink(data);
}

export async function updateProfileLinkUrl(id: string, url: string): Promise<ProfileLink> {
  const { data, error } = await supabase
    .from('profile_links')
    .update({ url })
    .eq('id', id)
    .select(PROFILE_LINK_SELECT)
    .single<ProfileLinkRow>();

  if (error || !data) {
    throw new Error(`Failed to update profile link: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileLink(data);
}

export async function createProfileLink(
  userId: string,
  input: { type?: ProfileLinkType; platformId?: string; url: string }
): Promise<ProfileLink> {
  const payload = {
    user_id: userId,
    type: input.type ?? null,
    platform_id: input.platformId ?? null,
    url: input.url,
    is_active: true,
  };

  const query = input.platformId
    ? supabase.from('profile_links').upsert(payload, { onConflict: 'user_id,platform_id' })
    : supabase.from('profile_links').insert(payload);

  const { data, error } = await query
    .select(PROFILE_LINK_SELECT)
    .single<ProfileLinkRow>();

  if (input.platformId && isMissingConflictTargetError(error)) {
    const { data: existing, error: findError } = await supabase
      .from('profile_links')
      .select(PROFILE_LINK_SELECT)
      .eq('user_id', userId)
      .eq('platform_id', input.platformId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle<ProfileLinkRow>();

    if (findError) {
      throw new Error(`Failed to find profile link: ${findError.message}`);
    }

    if (existing) {
      const { data: updated, error: updateError } = await supabase
        .from('profile_links')
        .update({ url: input.url, is_active: true })
        .eq('id', existing.id)
        .select(PROFILE_LINK_SELECT)
        .single<ProfileLinkRow>();

      if (updateError || !updated) {
        throw new Error(`Failed to update profile link: ${updateError?.message ?? 'Unknown error'}`);
      }

      return mapProfileLink(updated);
    }

    const { data: inserted, error: insertError } = await supabase
      .from('profile_links')
      .insert(payload)
      .select(PROFILE_LINK_SELECT)
      .single<ProfileLinkRow>();

    if (insertError || !inserted) {
      throw new Error(`Failed to create profile link: ${insertError?.message ?? 'Unknown error'}`);
    }

    return mapProfileLink(inserted);
  }

  if (error || !data) {
    throw new Error(`Failed to create profile link: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileLink(data);
}

export async function deleteProfileLink(id: string): Promise<void> {
  const { error } = await supabase
    .from('profile_links')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to delete profile link: ${error.message}`);
  }
}
