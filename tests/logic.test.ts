import { mockProfiles } from '../src/data/mock';
import {
  FREE_DAILY_LIKE_LIMIT,
  canLike,
  compatibility,
  filterProfiles,
  remainingLikes,
  shouldMatch,
} from '../src/domain/logic';
import type { Subscription, Swipe } from '../src/domain/types';

const free: Subscription = { plan: 'free', active: false, simulated: true };
const premium: Subscription = { plan: 'monthly', active: true, simulated: true };

function swipe(index: number): Swipe {
  return {
    id: String(index),
    fromUserId: 'me',
    toProfileId: `profile-${index}`,
    action: 'like',
    createdAt: new Date().toISOString(),
  };
}

describe('limite gratuito', () => {
  it('permite 30 curtidas por dia', () => {
    expect(remainingLikes([], free)).toBe(FREE_DAILY_LIKE_LIMIT);
    expect(canLike(Array.from({ length: 29 }, (_, index) => swipe(index)), free)).toBe(true);
    expect(canLike(Array.from({ length: 30 }, (_, index) => swipe(index)), free)).toBe(false);
  });

  it('Premium tem curtidas ilimitadas', () => {
    expect(remainingLikes(Array.from({ length: 100 }, (_, index) => swipe(index)), premium)).toBe(
      Number.POSITIVE_INFINITY,
    );
  });
});

describe('match', () => {
  it('só cria match quando a curtida é mútua', () => {
    const likesYou = mockProfiles.find((profile) => profile.likesYou)!;
    const doesNotLikeYou = mockProfiles.find((profile) => !profile.likesYou)!;
    expect(shouldMatch('like', likesYou)).toBe(true);
    expect(shouldMatch('super', likesYou)).toBe(true);
    expect(shouldMatch('pass', likesYou)).toBe(false);
    expect(shouldMatch('like', doesNotLikeYou)).toBe(false);
  });
});

describe('filtros e compatibilidade', () => {
  it('filtra idade, distância, intenção, interesse, vistos e bloqueados', () => {
    const result = filterProfiles(
      mockProfiles,
      { minAge: 28, maxAge: 31, maxDistanceKm: 100, intention: 'relacionamento-serio', interest: 'música' },
      new Set(['mariana']),
      new Set(['camila']),
    );
    expect(result.every((profile) => profile.age >= 28 && profile.age <= 31)).toBe(true);
    expect(result.some((profile) => profile.id === 'mariana')).toBe(false);
    expect(result.some((profile) => profile.id === 'camila')).toBe(false);
  });

  it('compatibilidade fica entre 0 e 98', () => {
    const score = compatibility(['tecnologia', 'música', 'praia'], mockProfiles[0]);
    expect(score).toBeGreaterThan(70);
    expect(score).toBeLessThanOrEqual(98);
  });
});

describe('apresentação completa do perfil', () => {
  it('todos os perfis fictícios adultos têm seções de apresentação', () => {
    expect(mockProfiles.length).toBeGreaterThan(0);
    for (const profile of mockProfiles) {
      expect(profile.age).toBeGreaterThanOrEqual(18);
      expect(profile.presentation.lookingForLabel).toBeTruthy();
      expect(profile.presentation.galleryLabels.length).toBeGreaterThanOrEqual(4);
      expect(profile.presentation.education).toBeTruthy();
      expect(profile.presentation.languages.length).toBeGreaterThan(0);
      expect(profile.presentation.secretTalent).toBeTruthy();
      expect(profile.presentation.music.title).toBeTruthy();
      expect(profile.interests.length).toBeGreaterThan(6);
    }
  });
});
