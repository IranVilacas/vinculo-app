import { mockProfiles } from '../data/mock';
import type { Match, Profile } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { assertNoError } from './errors';
import { matchRowToMatch, matchRowToProfile } from './mappers';
import { mockState } from './mockState';

export interface MatchWithProfile {
  match: Match;
  profile: Profile;
  status: 'active' | 'blocked' | 'closed';
}

export async function listMatches(): Promise<MatchWithProfile[]> {
  if (!isSupabaseConfigured) {
    return mockState.matches.flatMap((match) => {
      const profile = mockProfiles.find((item) => item.id === match.profileId);
      return profile ? [{ match, profile, status: 'active' as const }] : [];
    });
  }

  const { data, error } = await requireSupabase().rpc('get_my_matches');
  assertNoError(error, 'Não foi possível carregar seus matches.');

  return (data ?? []).map((row) => ({
    match: matchRowToMatch(row),
    profile: matchRowToProfile(row),
    status: row.status,
  }));
}
