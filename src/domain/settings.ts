import type { AppSettings, DistanceUnit, PremiumTier } from './types';

export const PREMIUM_TIERS: Array<{
  id: PremiumTier;
  label: string;
  description: string;
  accent: string;
}> = [
  {
    id: 'plus',
    label: 'Vínculo Plus',
    description: 'Curtidas ilimitadas, voltar perfil e descoberta sem o limite diário.',
    accent: '#fb2c55',
  },
  {
    id: 'gold',
    label: 'Vínculo Gold',
    description: 'Veja quem curtiu você, preferências avançadas e destaques semanais.',
    accent: '#f59e0b',
  },
  {
    id: 'platinum',
    label: 'Vínculo Platinum',
    description: 'Prioridade nas curtidas, mensagem antes do match e recursos completos.',
    accent: '#cbd5e1',
  },
];

export const defaultSettings: AppSettings = {
  premiumTier: 'plus',
  superLikes: 3,
  boosts: 1,
  anonymousMode: false,
  passportMode: false,
  phoneVerified: false,
  emailVerified: false,
  connectedGoogle: false,
  connectedApple: false,
  expandDistance: false,
  expandAge: false,
  interestedIn: 'Todas as pessoas',
  minPhotos: 1,
  requireBio: false,
  selectedInterests: [],
  selectedLanguages: [],
  premiumPreferences: {
    lookingFor: 'Selecionar',
    interestedIn: 'Selecionar',
    zodiac: 'Selecionar',
    educationLevel: 'Selecionar',
    family: 'Selecionar',
    communicationStyle: 'Selecionar',
    loveLanguage: 'Selecionar',
    pets: 'Selecionar',
    drinking: 'Selecionar',
    smoking: 'Selecionar',
    physicalActivity: 'Selecionar',
  },
  visibility: 'standard',
  showProfile: true,
  verifiedChatOnly: false,
  blockContacts: false,
  darkMode: true,
  haptics: true,
  autoplayVideos: 'wifi',
  photoDataSharing: false,
  username: 'usuario.vinculo',
  modes: {
    doubleDate: false,
    group: false,
    music: true,
    astrology: false,
  },
  activeStatus: true,
  notifications: true,
  emailNotifications: false,
  distanceUnit: 'km',
};

export function formatDistance(distanceKm: number, unit: DistanceUnit): string {
  if (!Number.isFinite(distanceKm)) return 'distância aproximada não informada';
  if (unit === 'mi') {
    const miles = distanceKm * 0.621371;
    return miles < 1 ? 'menos de 1 mi de distância' : `a ${Math.round(miles)} mi de distância`;
  }
  return distanceKm < 1 ? 'menos de 1 km de distância' : `a ${Math.round(distanceKm)} km de distância`;
}

export function tierForPlan(plan: 'daily' | 'monthly' | 'annual'): PremiumTier {
  if (plan === 'annual') return 'platinum';
  if (plan === 'monthly') return 'gold';
  return 'plus';
}
