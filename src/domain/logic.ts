import type { Match, Preferences, Profile, Subscription, Swipe, SwipeAction } from './types';

export const FREE_DAILY_LIKE_LIMIT = 30;

export const PREMIUM_PLANS = [
  { id: 'daily', label: 'Diária', price: 'R$ 10,00', period: 'por 24 horas', badge: 'Para testar' },
  { id: 'monthly', label: 'Mensal', price: 'R$ 29,00', period: 'por mês', badge: 'Mais flexível' },
  { id: 'annual', label: 'Anual', price: 'R$ 359,00', period: 'por ano', badge: '10% de desconto' },
] as const;

export function isPremium(subscription: Subscription): boolean {
  return subscription.active && subscription.plan !== 'free';
}

export function remainingLikes(swipes: Swipe[], subscription: Subscription, today = new Date()): number {
  if (isPremium(subscription)) return Number.POSITIVE_INFINITY;
  const day = today.toISOString().slice(0, 10);
  const used = swipes.filter(
    (swipe) => swipe.action !== 'pass' && swipe.createdAt.slice(0, 10) === day,
  ).length;
  return Math.max(0, FREE_DAILY_LIKE_LIMIT - used);
}

export function canLike(swipes: Swipe[], subscription: Subscription): boolean {
  return remainingLikes(swipes, subscription) > 0;
}

export function filterProfiles(
  profiles: Profile[],
  preferences: Preferences,
  seenProfileIds: Set<string>,
  blockedProfileIds: Set<string>,
): Profile[] {
  return profiles
    .filter((profile) => !seenProfileIds.has(profile.id))
    .filter((profile) => !blockedProfileIds.has(profile.id))
    .filter((profile) => profile.age >= preferences.minAge && profile.age <= preferences.maxAge)
    .filter((profile) => profile.distanceKm <= preferences.maxDistanceKm)
    .filter((profile) => preferences.intention === 'todas' || profile.intention === preferences.intention)
    .filter(
      (profile) =>
        !preferences.interest ||
        profile.interests.some((interest) =>
          interest.toLowerCase().includes(preferences.interest.toLowerCase()),
        ),
    )
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function compatibility(currentInterests: string[], profile: Profile): number {
  const shared = profile.interests.filter((interest) => currentInterests.includes(interest)).length;
  const base = profile.intention === 'relacionamento-serio' ? 72 : 64;
  return Math.min(98, base + shared * 7 + (profile.verifiedConcept ? 3 : 0));
}

export function shouldMatch(action: SwipeAction, profile: Profile): boolean {
  return action !== 'pass' && profile.likesYou;
}

export function createMatch(profile: Profile): Match {
  return {
    id: `match-${profile.id}`,
    profileId: profile.id,
    createdAt: new Date().toISOString(),
    unread: 1,
  };
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
