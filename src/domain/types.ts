export type Intention = 'relacionamento-serio' | 'conhecer-com-calma' | 'amizade-primeiro';

export interface LocationPlace {
  city: string;
  state: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface ProfileMusic {
  title: string;
  artist: string;
  note: string;
}

export interface ProfilePresentation {
  lookingForLabel: string;
  lookingForChip: string;
  galleryLabels: string[];
  heightCm?: number;
  education: string;
  pronouns?: string;
  orientation?: string;
  languages: string[];
  secretTalent: string;
  family: string;
  loveLanguage: string;
  educationLevel: string;
  communicationStyle: string;
  physicalActivity: string;
  drinking: string;
  smoking: string;
  socialMedia: string;
  zodiac?: string;
  pets?: string;
  music: ProfileMusic;
}

export interface Profile {
  id: string;
  name: string;
  age: number;
  bio: string;
  occupation: string;
  intention: Intention;
  interests: string[];
  values: string[];
  location: LocationPlace;
  distanceKm: number;
  gradient: [string, string];
  prompts: string[];
  likesYou: boolean;
  photoUrls?: string[];
  verifiedConcept: boolean;
  presentation: ProfilePresentation;
}

export interface CurrentUser {
  id: string;
  name: string;
  age: number;
  birthDate?: string;
  bio: string;
  occupation?: string;
  intention: Intention;
  interests: string[];
  values?: string[];
  prompts?: string[];
  location: LocationPlace;
  adultVerified?: boolean;
  photoUrl?: string;
  photoUrls?: string[];
}

export type PremiumTier = 'plus' | 'gold' | 'platinum';
export type DistanceUnit = 'km' | 'mi';
export type VisibilityMode = 'standard' | 'anonymous';
export type AutoplayVideos = 'always' | 'wifi' | 'never';

export interface PremiumPreferences {
  lookingFor: string;
  interestedIn: string;
  zodiac: string;
  educationLevel: string;
  family: string;
  communicationStyle: string;
  loveLanguage: string;
  pets: string;
  drinking: string;
  smoking: string;
  physicalActivity: string;
}

export interface AppSettings {
  premiumTier: PremiumTier;
  superLikes: number;
  boosts: number;
  anonymousMode: boolean;
  passportMode: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
  connectedGoogle: boolean;
  connectedApple: boolean;
  expandDistance: boolean;
  expandAge: boolean;
  interestedIn: string;
  minPhotos: number;
  requireBio: boolean;
  selectedInterests: string[];
  selectedLanguages: string[];
  premiumPreferences: PremiumPreferences;
  visibility: VisibilityMode;
  showProfile: boolean;
  verifiedChatOnly: boolean;
  blockContacts: boolean;
  darkMode: boolean;
  haptics: boolean;
  autoplayVideos: AutoplayVideos;
  photoDataSharing: boolean;
  username: string;
  modes: {
    doubleDate: boolean;
    group: boolean;
    music: boolean;
    astrology: boolean;
  };
  activeStatus: boolean;
  notifications: boolean;
  emailNotifications: boolean;
  distanceUnit: DistanceUnit;
}

export interface Preferences {
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
  intention: Intention | 'todas';
  interest: string;
  expandDistance?: boolean;
  expandAge?: boolean;
  minPhotos?: number;
  requireBio?: boolean;
  selectedInterests?: string[];
  selectedLanguages?: string[];
  premiumPreferences?: Partial<PremiumPreferences>;
}

export type SwipeAction = 'like' | 'pass' | 'super';

export interface Swipe {
  id: string;
  fromUserId: string;
  toProfileId: string;
  action: SwipeAction;
  createdAt: string;
}

export interface Match {
  id: string;
  profileId: string;
  createdAt: string;
  unread: number;
}

export interface Message {
  id: string;
  matchId: string;
  sender: 'me' | 'them';
  text: string;
  createdAt: string;
}

export type PlanId = 'free' | 'daily' | 'monthly' | 'annual';

export interface Subscription {
  plan: PlanId;
  tier?: PremiumTier;
  active: boolean;
  startedAt?: string;
  simulated: true;
}

export interface ReportBlock {
  id: string;
  profileId: string;
  kind: 'report' | 'block';
  reason: string;
  createdAt: string;
}
