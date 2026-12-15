import { mockProfiles, openingMessages } from '../data/mock';
import { canLike, createMatch, remainingLikes, shouldMatch } from '../domain/logic';
import type { Profile, Swipe, SwipeAction } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { assertNoError, ServiceError } from './errors';
import { mockState } from './mockState';

export interface RecordSwipeResult {
  source: 'mock' | 'supabase';
  matched: boolean;
  matchId: string | null;
  remainingLikes: number;
  alreadyRecorded: boolean;
}

export async function recordSwipe(
  targetProfileId: string,
  action: SwipeAction,
  targetProfile?: Profile,
): Promise<RecordSwipeResult> {
  if (!isSupabaseConfigured) {
    const profile = targetProfile ?? mockProfiles.find((item) => item.id === targetProfileId);
    if (!profile) throw new ServiceError('Perfil fictício não encontrado.', 'profile_not_found');

    const existing = mockState.swipes.find((swipe) => swipe.toProfileId === targetProfileId);
    if (existing) {
      const existingMatch = mockState.matches.find((match) => match.profileId === targetProfileId);
      return {
        source: 'mock',
        matched: Boolean(existingMatch),
        matchId: existingMatch?.id ?? null,
        remainingLikes: remainingLikes(mockState.swipes, mockState.subscription),
        alreadyRecorded: true,
      };
    }

    if (action !== 'pass' && !canLike(mockState.swipes, mockState.subscription)) {
      throw new ServiceError('Limite diário de curtidas atingido.', 'daily_like_limit');
    }

    const swipe: Swipe = {
      id: `${Date.now()}-${targetProfileId}`,
      fromUserId: mockState.currentUser.id,
      toProfileId: targetProfileId,
      action,
      createdAt: new Date().toISOString(),
    };
    mockState.swipes = [...mockState.swipes, swipe];

    let matchId: string | null = null;
    if (shouldMatch(action, profile)) {
      const match = createMatch(profile);
      matchId = match.id;
      mockState.matches = [match, ...mockState.matches];
      mockState.messages = [...mockState.messages, ...openingMessages(match.id, profile.name)];
    }

    return {
      source: 'mock',
      matched: Boolean(matchId),
      matchId,
      remainingLikes: remainingLikes(mockState.swipes, mockState.subscription),
      alreadyRecorded: false,
    };
  }

  const { data, error } = await requireSupabase().rpc('record_swipe', {
    p_to_user_id: targetProfileId,
    p_action: action,
  });
  assertNoError(error, 'Não foi possível registrar sua escolha.');

  const row = data?.[0];
  if (!row) throw new ServiceError('O servidor não retornou o resultado do swipe.', 'missing_swipe_result');

  return {
    source: 'supabase',
    matched: row.matched,
    matchId: row.match_id,
    remainingLikes: row.remaining_likes ?? Number.POSITIVE_INFINITY,
    alreadyRecorded: row.already_recorded,
  };
}

export async function listOwnSwipes(): Promise<Swipe[]> {
  if (!isSupabaseConfigured) return [...mockState.swipes];

  const { data, error } = await requireSupabase()
    .from('swipes')
    .select('*')
    .order('created_at', { ascending: false });
  assertNoError(error, 'Não foi possível carregar suas escolhas.');

  return (data ?? []).map((row) => ({
    id: row.id,
    fromUserId: row.from_user_id,
    toProfileId: row.to_user_id,
    action: row.action,
    createdAt: row.created_at,
  }));
}
