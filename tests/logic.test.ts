import { mockProfiles } from '../src/data/mock';
import {
  FREE_DAILY_LIKE_LIMIT,
  canLike,
  compatibility,
  filterProfiles,
  remainingLikes,
  shouldMatch,
} from '../src/domain/logic';
import { exploreCategories, matchesExploreCategory } from '../src/domain/explore';
import { defaultSettings, formatDistance } from '../src/domain/settings';
import { darkTheme, getAppTheme, lightTheme } from '../src/theme';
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

describe('configurações e preferências avançadas', () => {
  it('tem estado padrão seguro e fictício', () => {
    expect(defaultSettings.username).toBe('usuario.vinculo');
    expect(defaultSettings.distanceUnit).toBe('km');
    expect(defaultSettings.showProfile).toBe(true);
    expect(defaultSettings.photoDataSharing).toBe(false);
  });

  it('formata distância em km e milhas', () => {
    expect(formatDistance(10, 'km')).toContain('10 km');
    expect(formatDistance(10, 'mi')).toContain('6 mi');
  });

  it('expande idade/distância e aplica preferências Premium', () => {
    const expanded = filterProfiles(
      mockProfiles,
      {
        minAge: 30,
        maxAge: 30,
        maxDistanceKm: 20,
        intention: 'todas',
        interest: '',
        expandAge: true,
        expandDistance: true,
      },
      new Set(),
      new Set(),
    );
    expect(expanded.some((profile) => profile.id === 'camila')).toBe(true);

    const premiumFiltered = filterProfiles(
      mockProfiles,
      {
        minAge: 18,
        maxAge: 99,
        maxDistanceKm: 20000,
        intention: 'todas',
        interest: '',
        minPhotos: 4,
        requireBio: true,
        selectedInterests: ['tecnologia'],
        selectedLanguages: ['Português'],
        premiumPreferences: {
          lookingFor: 'Relacionamento sério',
          zodiac: 'Áries',
          pets: 'Tenho cachorro',
        },
      },
      new Set(),
      new Set(),
    );
    expect(premiumFiltered.map((profile) => profile.id)).toEqual(['mariana']);
  });
});

describe('explorar e temas', () => {
  it('todas as categorias têm perfis fictícios compatíveis', () => {
    for (const category of exploreCategories) {
      expect(
        mockProfiles.some((profile) => matchesExploreCategory(profile, category.id)),
      ).toBe(true);
    }
    expect(exploreCategories.map((category) => category.label)).toEqual(
      expect.arrayContaining([
        'Não monogâmico',
        'Fãs de esporte',
        'Amantes de comida',
        'Autocuidado',
        'Novas amizades',
        'Viciados em série',
        'Gamers',
        'Relacionamento sério',
        'Compromisso sério',
        'Planos pra hoje?',
        'Algo casual',
        'Perfil verificado',
      ]),
    );
  });

  it('tema escuro é preto/branco e claro é branco/preto', () => {
    expect(defaultSettings.darkMode).toBe(true);
    expect(darkTheme.colors.background).toBe('#000000');
    expect(darkTheme.colors.text).toBe('#ffffff');
    expect(lightTheme.colors.background).toBe('#ffffff');
    expect(lightTheme.colors.text).toBe('#000000');
    expect(getAppTheme(true)).toBe(darkTheme);
    expect(getAppTheme(false)).toBe(lightTheme);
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

import { clampDistanceKm, canSeeWhoLikedYou, FREE_MAX_DISTANCE_KM } from '../src/domain/logic';
describe('regras Plus',()=>{
 it('grátis até 130km, mundo todo só premium',()=>{expect(clampDistanceKm(20000,false)).toBe(FREE_MAX_DISTANCE_KM);expect(clampDistanceKm(20000,true)).toBe(20000);});
 it('quem curtiu só premium',()=>{expect(canSeeWhoLikedYou(free)).toBe(false);expect(canSeeWhoLikedYou(premium)).toBe(true);});
});
