import { supabase } from '../lib/supabaseClient';

export type ProfileRecord = {
  id: string;
  username?: string;
  avatarUrl?: string;
  isUserVisited?: boolean;
  displayName?: string;
  bio?: string;
};

type RawProfileRecord = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  is_user_visited: boolean | null;
  display_name?: string | null;
  bio?: string | null;
};

const PROFILE_COLUMNS = 'id, username, avatar_url, is_user_visited';
const PROFILE_DETAIL_COLUMNS = `${PROFILE_COLUMNS}, display_name, bio`;

const mapProfileRecord = (record: RawProfileRecord | null): ProfileRecord | null => {
  if (!record) return null;
  return {
    id: record.id,
    username: record.username ?? undefined,
    avatarUrl: record.avatar_url ?? undefined,
    isUserVisited: record.is_user_visited ?? undefined,
    displayName: record.display_name ?? undefined,
    bio: record.bio ?? undefined,
  };
};

export async function getProfile(userId: string): Promise<ProfileRecord | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_DETAIL_COLUMNS)
    .eq('id', userId)
    .maybeSingle<RawProfileRecord>();

  if (error) {
    if (error.code === 'PGRST204' || error.code === '42703') {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', userId)
        .maybeSingle<RawProfileRecord>();

      if (!fallbackError) return mapProfileRecord(fallbackData);
    }

    throw new Error(`Failed to fetch profile: ${error.message}`);
  }

  return mapProfileRecord(data);
}

export async function createProfile(userId: string): Promise<ProfileRecord> {
  const { error: insertError } = await supabase
    .from('profiles')
    .insert({ id: userId });

  if (insertError) {
    if (insertError.code === '23505') {
      const existingProfile = await getProfile(userId);
      if (existingProfile) return existingProfile;
    }

    throw new Error(`Failed to create profile: ${insertError.message}`);
  }

  return (await getProfile(userId)) ?? { id: userId };
}

export async function updateUsername(userId: string, username: string): Promise<ProfileRecord> {
  const normalized = username.trim().toLowerCase();

  const { data, error } = await supabase
    .from('profiles')
    .update({ username: normalized })
    .eq('id', userId)
    .select(PROFILE_DETAIL_COLUMNS)
    .single<RawProfileRecord>();

  if (error || !data) {
    if ((error as { code?: string })?.code === '23505') {
      throw new Error('이미 사용 중인 Username입니다.');
    }

    throw new Error(`Failed to update username: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileRecord(data) ?? { id: userId };
}

export async function getProfileByUsername(username: string): Promise<ProfileRecord | null> {
  const normalized = username.trim().toLowerCase();

  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_DETAIL_COLUMNS)
    .eq('username', normalized)
    .maybeSingle<RawProfileRecord>();

  if (error) {
    if (error.code === 'PGRST204' || error.code === '42703') {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('username', normalized)
        .maybeSingle<RawProfileRecord>();

      if (!fallbackError) return mapProfileRecord(fallbackData);
    }

    throw new Error(`Failed to fetch profile by username: ${error.message}`);
  }

  return mapProfileRecord(data);
}

export async function updateIsUserVisited(userId: string, isUserVisited: boolean): Promise<ProfileRecord> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_user_visited: isUserVisited })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single<RawProfileRecord>();

  if (error || !data) {
    throw new Error(`Failed to update isUserVisited: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileRecord(data) ?? { id: userId };
}

export async function checkUsernameAvailability(username: string, userId: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return false;

  const { data, error } = await supabase.rpc('is_username_available', {
    candidate: normalized,
  });

  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      const { data: existing, error: fallbackError } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', normalized)
        .neq('id', userId)
        .maybeSingle<{ id: string }>();

      if (!fallbackError) return existing == null;
    }
    throw new Error(`Failed to check username: ${error.message}`);
  }

  return data === true;
}

export async function updateProfileDetails(
  userId: string,
  details: { displayName: string; bio: string }
): Promise<ProfileRecord> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: details.displayName.trim(), bio: details.bio.trim() })
    .eq('id', userId)
    .select(PROFILE_DETAIL_COLUMNS)
    .single<RawProfileRecord>();

  if (error || !data) {
    if (error?.code === 'PGRST204' || error?.code === '42703') {
      console.warn('Profile detail columns are not available until the profiles migration is applied.');
      return { id: userId, displayName: details.displayName.trim(), bio: details.bio.trim() };
    }
    throw new Error(`Failed to update profile details: ${error?.message ?? 'Unknown error'}`);
  }

  return mapProfileRecord(data) ?? { id: userId };
}
