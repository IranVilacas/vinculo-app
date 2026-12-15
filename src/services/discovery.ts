import { mockProfiles } from '../data/mock';
import { filterProfiles } from '../domain/logic';
import type { LocationPlace, Preferences, Profile } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { assertNoError } from './errors';
import { discoveryRowToProfile } from './mappers';
import { mockState } from './mockState';

export interface DiscoveryOptions {
  preferences: Preferences;
  discoveryLocation?: LocationPlace;
  limit?: number;
}

export async function listDiscoveryProfiles(options: DiscoveryOptions): Promise<Profile[]> {
  const { preferences, discoveryLocation, limit = 50 } = options;

  if (!isSupabaseConfigured) {
    const seen = new Set(mockState.swipes.map((swipe) => swipe.toProfileId));
    const blocked = new Set(
      mockState.reportsBlocks.filter((item) => item.kind === 'block').map((item) => item.profileId),
    );
    let profiles = filterProfiles(mockProfiles, preferences, seen, blocked);

    if (discoveryLocation) {
      const query = [discoveryLocation.city, discoveryLocation.state, discoveryLocation.country]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const local = profiles.filter((profile) =>
        [profile.location.city, profile.location.state, profile.location.country]
          .join(' ')
          .toLowerCase()
          .includes(discoveryLocation.city.toLowerCase()),
      );
      profiles = local.length > 0 || query ? local : profiles;
    }

    return profiles.slice(0, limit);
  }

  const { data, error } = await requireSupabase().rpc('get_discovery_profiles', {
    p_min_age: preferences.minAge,
    p_max_age: preferences.maxAge,
    p_max_distance_km: preferences.maxDistanceKm,
    p_intention: preferences.intention,
    p_interest: preferences.interest,
    p_city: discoveryLocation?.city || null,
    p_state: discoveryLocation?.state || null,
    p_country: discoveryLocation?.country || null,
    p_limit: limit,
  });
  assertNoError(error, 'Não foi possível carregar perfis para descoberta.');
  return (data ?? []).map(discoveryRowToProfile);
}

export async function listWhoLikedMe(): Promise<Profile[]> {
  if (!isSupabaseConfigured) return mockProfiles.filter((p)=>p.likesYou);
  const {data,error}=await requireSupabase().rpc('get_who_liked_me');
  assertNoError(error,'Quem curtiu você é recurso Plus/Premium.');
  return (data??[]).map(discoveryRowToProfile);
}
