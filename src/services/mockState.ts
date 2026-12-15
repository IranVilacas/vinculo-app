import { currentUserMock } from '../data/mock';
import type {
  CurrentUser,
  Match,
  Message,
  Preferences,
  ReportBlock,
  Subscription,
  Swipe,
} from '../domain/types';

export interface MockState {
  currentUser: CurrentUser;
  preferences: Preferences;
  swipes: Swipe[];
  matches: Match[];
  messages: Message[];
  subscription: Subscription;
  reportsBlocks: ReportBlock[];
}

export const mockState: MockState = {
  currentUser: { ...currentUserMock },
  preferences: {
    minAge: 18,
    maxAge: 99,
    maxDistanceKm: 20000,
    intention: 'todas',
    interest: '',
  },
  swipes: [],
  matches: [],
  messages: [],
  subscription: { plan: 'free', active: false, simulated: true },
  reportsBlocks: [],
};

export function resetMockState(): void {
  mockState.currentUser = { ...currentUserMock };
  mockState.swipes = [];
  mockState.matches = [];
  mockState.messages = [];
  mockState.subscription = { plan: 'free', active: false, simulated: true };
  mockState.reportsBlocks = [];
}
