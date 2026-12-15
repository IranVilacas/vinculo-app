import type { Profile } from './types';

export interface ExploreCategory {
  id: string;
  label: string;
  symbol: string;
  description: string;
  fictionalCount: string;
  colors: [string, string];
}

export const exploreCategories: ExploreCategory[] = [
  {
    id: 'nao-monogamico',
    label: 'Não monogâmico',
    symbol: '∞',
    description: 'Relações abertas com consentimento, acordos claros e respeito.',
    fictionalCount: '1,8 mil',
    colors: ['#7c3aed', '#db2777'],
  },
  {
    id: 'fas-de-esporte',
    label: 'Fãs de esporte',
    symbol: '◉',
    description: 'Treino, trilha, corrida e vida ativa.',
    fictionalCount: '4,2 mil',
    colors: ['#15803d', '#84cc16'],
  },
  {
    id: 'amantes-de-comida',
    label: 'Amantes de comida',
    symbol: '◍',
    description: 'Cozinhar juntos, descobrir restaurantes e tours gastronômicos.',
    fictionalCount: '3,7 mil',
    colors: ['#b45309', '#f59e0b'],
  },
  {
    id: 'autocuidado',
    label: 'Autocuidado',
    symbol: '❀',
    description: 'Equilíbrio, bem-estar e tempo de qualidade.',
    fictionalCount: '2,9 mil',
    colors: ['#0f766e', '#5eead4'],
  },
  {
    id: 'novas-amizades',
    label: 'Novas amizades',
    symbol: '✿',
    description: 'Conhecer pessoas e construir vínculo com calma.',
    fictionalCount: '5,1 mil',
    colors: ['#0369a1', '#38bdf8'],
  },
  {
    id: 'viciados-em-serie',
    label: 'Viciados em série',
    symbol: '▣',
    description: 'Cinema, anime e maratonas para comentar juntos.',
    fictionalCount: '6,4 mil',
    colors: ['#312e81', '#7c3aed'],
  },
  {
    id: 'gamers',
    label: 'Gamers',
    symbol: '✚',
    description: 'Games, tecnologia e cultura geek.',
    fictionalCount: '4,8 mil',
    colors: ['#111827', '#22c55e'],
  },
  {
    id: 'relacionamento-serio',
    label: 'Relacionamento sério',
    symbol: '♥',
    description: 'Intenção clara, respeito e projeto de vida.',
    fictionalCount: '8,6 mil',
    colors: ['#be123c', '#fb7185'],
  },
  {
    id: 'compromisso-serio',
    label: 'Compromisso sério',
    symbol: '◆',
    description: 'Estabilidade, reciprocidade e compromisso.',
    fictionalCount: '3,3 mil',
    colors: ['#881337', '#e11d63'],
  },
  {
    id: 'planos-pra-hoje',
    label: 'Planos pra hoje?',
    symbol: '☀',
    description: 'Perfis próximos para um café ou passeio leve.',
    fictionalCount: '927',
    colors: ['#c2410c', '#facc15'],
  },
  {
    id: 'algo-casual',
    label: 'Algo casual',
    symbol: '≈',
    description: 'Conhecer sem pressa, sempre com consentimento e honestidade.',
    fictionalCount: '2,2 mil',
    colors: ['#0e7490', '#22d3ee'],
  },
  {
    id: 'perfil-verificado',
    label: 'Perfil verificado',
    symbol: '✓',
    description: 'Perfis fictícios com verificação conceitual concluída.',
    fictionalCount: '7,9 mil',
    colors: ['#075985', '#38bdf8'],
  },
  {
    id: 'perto-de-mim',
    label: 'Perto de mim',
    symbol: '⌖',
    description: 'Pessoas na sua região, com distância aproximada.',
    fictionalCount: '684',
    colors: ['#065f46', '#34d399'],
  },
  {
    id: 'praia-e-natureza',
    label: 'Praia e natureza',
    symbol: '≋',
    description: 'Mar, trilhas e planos ao ar livre.',
    fictionalCount: '3,1 mil',
    colors: ['#0369a1', '#2dd4bf'],
  },
  {
    id: 'arte-e-cultura',
    label: 'Arte e cultura',
    symbol: '✦',
    description: 'Fotografia, livros, cinema e criatividade.',
    fictionalCount: '2,6 mil',
    colors: ['#6d28d9', '#f472b6'],
  },
  {
    id: 'tecnologia',
    label: 'Tecnologia',
    symbol: '</>',
    description: 'Programação, produtos digitais e inovação.',
    fictionalCount: '3,9 mil',
    colors: ['#1e3a8a', '#06b6d4'],
  },
  {
    id: 'viagens',
    label: 'Viagens',
    symbol: '✈',
    description: 'Novos lugares, culturas e histórias.',
    fictionalCount: '5,7 mil',
    colors: ['#9a3412', '#fb923c'],
  },
  {
    id: 'musica',
    label: 'Música',
    symbol: '♪',
    description: 'Shows, playlists e conversa boa.',
    fictionalCount: '4,4 mil',
    colors: ['#86198f', '#e879f9'],
  },
];

const nonMonogamousMockIds = new Set(['beatriz', 'julia', 'akiko']);

function hasInterest(profile: Profile, terms: string[]): boolean {
  const haystack = [
    ...profile.interests,
    ...profile.values,
    profile.bio,
    profile.occupation,
    profile.presentation.physicalActivity,
    profile.presentation.lookingForLabel,
    profile.presentation.lookingForChip,
  ]
    .join(' ')
    .toLowerCase();
  return terms.some((term) => haystack.includes(term.toLowerCase()));
}

export function matchesExploreCategory(profile: Profile, categoryId: string | null): boolean {
  if (!categoryId) return true;

  switch (categoryId) {
    case 'nao-monogamico':
      return nonMonogamousMockIds.has(profile.id);
    case 'fas-de-esporte':
      return hasInterest(profile, ['trilha', 'academia', 'corrida', 'pilates', 'ioga', 'natação', 'dança', 'musculação', 'caminhada']);
    case 'amantes-de-comida':
      return hasInterest(profile, ['culinária', 'comida de rua', 'tours gastronômicos', 'cozinhar']);
    case 'autocuidado':
      return hasInterest(profile, ['amor próprio', 'pilates', 'ioga', 'psicóloga', 'bem-estar', 'equilíbrio', 'paz']);
    case 'novas-amizades':
      return profile.intention === 'amizade-primeiro' || profile.intention === 'conhecer-com-calma';
    case 'viciados-em-serie':
      return hasInterest(profile, ['cinema', 'anime', 'série']);
    case 'gamers':
      return hasInterest(profile, ['games', 'tecnologia', 'anime']);
    case 'relacionamento-serio':
      return profile.intention === 'relacionamento-serio';
    case 'compromisso-serio':
      return (
        profile.intention === 'relacionamento-serio' &&
        hasInterest(profile, ['compromisso', 'estabilidade', 'lealdade', 'projeto de vida', 'reciprocidade'])
      );
    case 'planos-pra-hoje':
      return profile.distanceKm <= 200;
    case 'algo-casual':
      return profile.intention === 'conhecer-com-calma' || profile.intention === 'amizade-primeiro';
    case 'perfil-verificado':
      return profile.verifiedConcept;
    case 'perto-de-mim':
      return profile.distanceKm <= 100;
    case 'praia-e-natureza':
      return hasInterest(profile, ['praia', 'natureza', 'trilha', 'mar']);
    case 'arte-e-cultura':
      return hasInterest(profile, ['arte', 'fotografia', 'livros', 'cinema', 'cultura', 'ilustradora']);
    case 'tecnologia':
      return hasInterest(profile, ['tecnologia', 'desenvolvedora', 'dados', 'software']);
    case 'viagens':
      return hasInterest(profile, ['viagens', 'viagem', 'culturas']);
    case 'musica':
      return hasInterest(profile, ['música']);
    default:
      return true;
  }
}

export function exploreCategoryById(categoryId: string | null): ExploreCategory | undefined {
  return exploreCategories.find((category) => category.id === categoryId);
}
