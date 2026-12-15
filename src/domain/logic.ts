import type { Match, Preferences, Profile, Subscription, Swipe, SwipeAction } from './types';

export const FREE_DAILY_LIKE_LIMIT = 30;
export const FREE_MAX_DISTANCE_KM = 130;
export const WORLD_MAX_DISTANCE_KM = 20000;
export function clampDistanceKm(distanceKm:number, premium:boolean){return premium?Math.min(distanceKm,WORLD_MAX_DISTANCE_KM):Math.min(distanceKm,FREE_MAX_DISTANCE_KM);}
export function canSeeWhoLikedYou(subscription:Subscription){return isPremium(subscription);}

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

function includesValue(value: string | undefined, selected: string | undefined): boolean {
  if (!selected || selected === 'Selecionar' || selected === 'Todas as pessoas') return true;
  return !!value && value.toLowerCase().includes(selected.toLowerCase());
}

export function filterProfiles(
  profiles: Profile[],
  preferences: Preferences,
  seenProfileIds: Set<string>,
  blockedProfileIds: Set<string>,
): Profile[] {
  const minAge = preferences.expandAge ? Math.max(18, preferences.minAge - 3) : preferences.minAge;
  const maxAge = preferences.expandAge ? preferences.maxAge + 3 : preferences.maxAge;
  const maxDistanceKm = preferences.expandDistance
    ? Math.max(preferences.maxDistanceKm + 25, preferences.maxDistanceKm * 1.5)
    : preferences.maxDistanceKm;
  const premium = preferences.premiumPreferences ?? {};

  return profiles
    .filter((profile) => !seenProfileIds.has(profile.id))
    .filter((profile) => !blockedProfileIds.has(profile.id))
    .filter((profile) => profile.age >= minAge && profile.age <= maxAge)
    .filter((profile) => profile.distanceKm <= maxDistanceKm)
    .filter((profile) => preferences.intention === 'todas' || profile.intention === preferences.intention)
    .filter(
      (profile) =>
        !preferences.interest ||
        profile.interests.some((interest) =>
          interest.toLowerCase().includes(preferences.interest.toLowerCase()),
        ),
    )
    .filter((profile) => profile.presentation.galleryLabels.length >= (preferences.minPhotos ?? 0))
    .filter((profile) => !preferences.requireBio || profile.bio.trim().length > 0)
    .filter(
      (profile) =>
        !preferences.selectedInterests?.length ||
        preferences.selectedInterests.some((interest) =>
          profile.interests.some((item) => item.toLowerCase() === interest.toLowerCase()),
        ),
    )
    .filter(
      (profile) =>
        !preferences.selectedLanguages?.length ||
        preferences.selectedLanguages.some((language) =>
          profile.presentation.languages.some((item) => item.toLowerCase().includes(language.toLowerCase())),
        ),
    )
    .filter((profile) => includesValue(profile.presentation.lookingForLabel, premium.lookingFor))
    .filter((profile) => includesValue(profile.presentation.zodiac, premium.zodiac))
    .filter((profile) => includesValue(profile.presentation.educationLevel, premium.educationLevel))
    .filter((profile) => includesValue(profile.presentation.family, premium.family))
    .filter((profile) => includesValue(profile.presentation.communicationStyle, premium.communicationStyle))
    .filter((profile) => includesValue(profile.presentation.loveLanguage, premium.loveLanguage))
    .filter((profile) => includesValue(profile.presentation.pets, premium.pets))
    .filter((profile) => includesValue(profile.presentation.drinking, premium.drinking))
    .filter((profile) => includesValue(profile.presentation.smoking, premium.smoking))
    .filter((profile) => includesValue(profile.presentation.physicalActivity, premium.physicalActivity))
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
