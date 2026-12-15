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
  verifiedConcept: boolean;
  presentation: ProfilePresentation;
}

export interface CurrentUser {
  id: string;
  name: string;
  age: number;
  bio: string;
  intention: Intention;
  interests: string[];
  location: LocationPlace;
}

export interface Preferences {
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
  intention: Intention | 'todas';
  interest: string;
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
