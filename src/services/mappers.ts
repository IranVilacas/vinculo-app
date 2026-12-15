import type {
  DiscoveryProfileRow,
  MatchListRow,
  PreferencesRow,
  ProfileRow,
  SubscriptionRow,
} from '../lib/database.types';
import type {
  CurrentUser,
  Match,
  Preferences,
  Profile,
  Subscription,
} from '../domain/types';
import { normalizeProfilePhotos } from '../domain/photos';

const GRADIENTS: Array<[string, string]> = [
  ['#e11d63', '#f59e0b'],
  ['#0f766e', '#38bdf8'],
  ['#7c3aed', '#ec4899'],
  ['#0369a1', '#14b8a6'],
  ['#b45309', '#ef4444'],
  ['#4338ca', '#06b6d4'],
];

export function ageFromBirthDate(birthDate: string, today = new Date()): number {
  const birth = new Date(`${birthDate}T00:00:00Z`);
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birth.getUTCDate())) age -= 1;
  return age;
}

export function gradientForId(id: string): [string, string] {
  const hash = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  return GRADIENTS[hash % GRADIENTS.length];
}

export function profileRowToCurrentUser(row: ProfileRow): CurrentUser {
  return {
    id: row.id,
    name: row.display_name,
    age: ageFromBirthDate(row.birth_date),
    birthDate: row.birth_date,
    bio: row.bio,
    occupation: row.occupation,
    intention: row.intention,
    interests: row.interests,
    values: row.values,
    prompts: row.prompts,
    location: {
      city: row.city,
      state: row.state,
      country: row.country,
      latitude: row.latitude_approx ?? undefined,
      longitude: row.longitude_approx ?? undefined,
    },
    adultVerified: row.is_adult_verified,
    photoUrl: normalizeProfilePhotos(row.photo_urls, row.photo_url)[0],
    photoUrls: normalizeProfilePhotos(row.photo_urls, row.photo_url),
  };
}

export function discoveryRowToProfile(row: DiscoveryProfileRow): Profile {
  const lookingForLabel =
    row.intention === 'relacionamento-serio'
      ? 'Relacionamento sério'
      : row.intention === 'amizade-primeiro'
        ? 'Amizade primeiro'
        : 'Conhecer com calma';

  return {
    id: row.id,
    name: row.display_name,
    age: row.age,
    bio: row.bio,
    occupation: row.occupation,
    intention: row.intention,
    interests: row.interests,
    values: row.values,
    location: { city: row.city, state: row.state, country: row.country },
    distanceKm: row.distance_km ?? Number.POSITIVE_INFINITY,
    gradient: gradientForId(row.id),
    prompts: row.prompts,
    // Nunca exponha ao cliente quem já curtiu o usuário antes do match.
    likesYou: false,
    photoUrls: normalizeProfilePhotos(row.photo_urls, row.photo_url),
    verifiedConcept: row.is_adult_verified,
    presentation: {
      lookingForLabel,
      lookingForChip: row.values[0] ?? 'Intenção clara',
      galleryLabels: ['Perfil', 'Interesses', 'Valores', 'Conversa'],
      education: 'Formação não informada',
      languages: ['Não informado'],
      secretTalent: row.prompts[0] ?? 'Conhecer conversando',
      family: 'Não informado',
      loveLanguage: 'Não informado',
      educationLevel: 'Não informado',
      communicationStyle: 'Não informado',
      physicalActivity: 'Não informado',
      drinking: 'Não informado',
      smoking: 'Não informado',
      socialMedia: 'Não informado',
      zodiac: 'Não informado',
      pets: 'Não informado',
      music: {
        title: 'Música favorita',
        artist: 'A definir no perfil',
        note: 'Conceito visual, sem áudio protegido.',
      },
    },
  };
}

export function matchRowToProfile(row: MatchListRow): Profile {
  return discoveryRowToProfile({
    id: row.other_user_id,
    display_name: row.display_name,
    age: row.age,
    bio: row.bio,
    occupation: row.occupation,
    intention: row.intention,
    interests: row.interests,
    values: row.values,
    prompts: row.prompts,
    city: row.city,
    state: row.state,
    country: row.country,
    distance_km: null,
    is_adult_verified: row.is_adult_verified,
    photo_url: row.photo_url ?? null,
    photo_urls: row.photo_urls ?? [],
  });
}

export function matchRowToMatch(row: MatchListRow): Match {
  return {
    id: row.match_id,
    profileId: row.other_user_id,
    createdAt: row.created_at,
    unread: row.unread_count,
  };
}

export function preferencesRowToPreferences(row: PreferencesRow): Preferences {
  return {
    minAge: row.min_age,
    maxAge: row.max_age,
    maxDistanceKm: row.max_distance_km,
    intention: row.intention,
    interest: row.interest,
  };
}

export function subscriptionRowToSubscription(row: SubscriptionRow | null): Subscription {
  if (!row) return { plan: 'free', active: false, simulated: true };

  const notExpired = !row.current_period_end || new Date(row.current_period_end) > new Date();
  return {
    plan: row.plan,
    active: row.status === 'active' && row.plan !== 'free' && notExpired,
    startedAt: row.updated_at,
    simulated: true,
  };
}
