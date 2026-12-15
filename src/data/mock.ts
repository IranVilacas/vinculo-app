import type { CurrentUser, Message, Profile, ProfilePresentation } from '../domain/types';

export const currentUserMock: CurrentUser = {
  id: 'me',
  name: 'Iran',
  age: 30,
  bio: 'Busco uma relação séria, com respeito, conversa boa e planos em comum.',
  intention: 'relacionamento-serio',
  interests: ['tecnologia', 'anime', 'música', 'praia', 'viagens'],
  location: { city: 'Rio das Ostras', state: 'RJ', country: 'Brasil' },
};

type MockProfileBase = Omit<Profile, 'presentation'>;

const mockProfileBases: MockProfileBase[] = [
  {
    id: 'mariana', name: 'Mariana', age: 29, occupation: 'Designer de produto',
    bio: 'Gosto de conversa sem pressa, café no fim da tarde e construir algo com calma e verdade.',
    intention: 'relacionamento-serio', interests: ['tecnologia', 'música', 'praia', 'fotografia'],
    values: ['respeito', 'família', 'honestidade'],
    location: { city: 'Rio das Ostras', state: 'RJ', country: 'Brasil' }, distanceKm: 4,
    gradient: ['#e11d63', '#f59e0b'], prompts: ['Um domingo perfeito: praia cedo e almoço sem celular.'],
    likesYou: true, verifiedConcept: true,
  },
  {
    id: 'camila', name: 'Camila', age: 31, occupation: 'Professora',
    bio: 'Valorizo presença, humor leve e planos que saem do papel.',
    intention: 'relacionamento-serio', interests: ['livros', 'viagens', 'anime', 'culinária'],
    values: ['lealdade', 'diálogo', 'crescimento'],
    location: { city: 'Macaé', state: 'RJ', country: 'Brasil' }, distanceKm: 28,
    gradient: ['#0f766e', '#38bdf8'], prompts: ['Me conquista quem sabe conversar e cumprir o que promete.'],
    likesYou: true, verifiedConcept: true,
  },
  {
    id: 'beatriz', name: 'Beatriz', age: 27, occupation: 'Analista de dados',
    bio: 'Entre planilhas e trilhas, procuro alguém para dividir a rotina e os sonhos.',
    intention: 'conhecer-com-calma', interests: ['tecnologia', 'trilha', 'música', 'cinema'],
    values: ['autonomia', 'respeito', 'curiosidade'],
    location: { city: 'Cabo Frio', state: 'RJ', country: 'Brasil' }, distanceKm: 62,
    gradient: ['#7c3aed', '#ec4899'], prompts: ['Primeiro encontro ideal: caminhada e sorvete.'],
    likesYou: false, verifiedConcept: true,
  },
  {
    id: 'larissa', name: 'Larissa', age: 33, occupation: 'Enfermeira',
    bio: 'Cuidar de pessoas é meu trabalho; na vida pessoal, quero reciprocidade.',
    intention: 'relacionamento-serio', interests: ['praia', 'família', 'música', 'viagens'],
    values: ['cuidado', 'fé', 'estabilidade'],
    location: { city: 'Rio de Janeiro', state: 'RJ', country: 'Brasil' }, distanceKm: 165,
    gradient: ['#db2777', '#fb7185'], prompts: ['Um valor inegociável: respeito.'],
    likesYou: true, verifiedConcept: false,
  },
  {
    id: 'ines', name: 'Inês', age: 30, occupation: 'Arquiteta',
    bio: 'Brasileira em Lisboa, apaixonada por cidades antigas e conversas profundas.',
    intention: 'relacionamento-serio', interests: ['viagens', 'fotografia', 'livros', 'música'],
    values: ['honestidade', 'cultura', 'projeto de vida'],
    location: { city: 'Lisboa', state: 'Lisboa', country: 'Portugal' }, distanceKm: 7480,
    gradient: ['#0369a1', '#14b8a6'], prompts: ['Se pudesse morar em qualquer lugar: perto do mar.'],
    likesYou: true, verifiedConcept: true,
  },
  {
    id: 'sofia', name: 'Sofía', age: 28, occupation: 'Desenvolvedora',
    bio: 'Trabalho com tecnologia, estudo português e quero uma relação com intenção clara.',
    intention: 'relacionamento-serio', interests: ['tecnologia', 'anime', 'games', 'viagens'],
    values: ['diálogo', 'respeito', 'ambição saudável'],
    location: { city: 'Madri', state: 'Madri', country: 'Espanha' }, distanceKm: 8150,
    gradient: ['#b45309', '#ef4444'], prompts: ['Meu hobby nerd favorito: montar setups e assistir anime.'],
    likesYou: false, verifiedConcept: true,
  },
  {
    id: 'julia', name: 'Julia', age: 26, occupation: 'Jornalista',
    bio: 'Curiosa pelo mundo, mas com vontade de criar raízes com a pessoa certa.',
    intention: 'conhecer-com-calma', interests: ['cinema', 'livros', 'praia', 'tecnologia'],
    values: ['liberdade', 'verdade', 'humor'],
    location: { city: 'São Paulo', state: 'SP', country: 'Brasil' }, distanceKm: 620,
    gradient: ['#4338ca', '#06b6d4'], prompts: ['Assunto que rende horas: histórias de viagem.'],
    likesYou: true, verifiedConcept: true,
  },
  {
    id: 'fernanda', name: 'Fernanda', age: 34, occupation: 'Empreendedora',
    bio: 'Já vivi o suficiente para saber que paz também é química.',
    intention: 'relacionamento-serio', interests: ['culinária', 'família', 'viagens', 'música'],
    values: ['paz', 'compromisso', 'generosidade'],
    location: { city: 'Belo Horizonte', state: 'MG', country: 'Brasil' }, distanceKm: 720,
    gradient: ['#15803d', '#84cc16'], prompts: ['Um plano simples que me faz feliz: cozinhar juntos.'],
    likesYou: false, verifiedConcept: true,
  },
  {
    id: 'akiko', name: 'Akiko', age: 29, occupation: 'Ilustradora',
    bio: 'Gosto de anime, cafés tranquilos e conhecer culturas diferentes com respeito.',
    intention: 'amizade-primeiro', interests: ['anime', 'fotografia', 'música', 'viagens'],
    values: ['gentileza', 'arte', 'paciência'],
    location: { city: 'Tóquio', state: 'Tóquio', country: 'Japão' }, distanceKm: 18500,
    gradient: ['#be123c', '#f97316'], prompts: ['Meu lugar favorito: uma livraria silenciosa.'],
    likesYou: true, verifiedConcept: true,
  },
  {
    id: 'clara', name: 'Clara', age: 32, occupation: 'Psicóloga',
    bio: 'Acredito em vínculo construído com escuta, limite e presença.',
    intention: 'relacionamento-serio', interests: ['livros', 'praia', 'cinema', 'culinária'],
    values: ['escuta', 'maturidade', 'afeto'],
    location: { city: 'Niterói', state: 'RJ', country: 'Brasil' }, distanceKm: 145,
    gradient: ['#0e7490', '#22c55e'], prompts: ['Relacionamento saudável para mim é parceria.'],
    likesYou: true, verifiedConcept: true,
  },
];

const presentationDetails: Record<string, ProfilePresentation> = {
  mariana: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Construir com calma',
    galleryLabels: ['Retrato fictício', 'Praia', 'Trabalho criativo', 'Café e conversa'],
    heightCm: 168, education: 'Design em universidade pública', pronouns: 'Ela/dela', languages: ['Português', 'Inglês'],
    secretTalent: 'Transformar ideias soltas em planos bonitos', family: 'Quero construir uma família no futuro',
    loveLanguage: 'Tempo de qualidade', educationLevel: 'Graduação completa', communicationStyle: 'Conversa aberta e respeitosa',
    physicalActivity: 'Algumas vezes por semana', drinking: 'Socialmente', smoking: 'Não fumo', socialMedia: 'Uso com moderação',
    music: { title: 'Maré Serena', artist: 'Artista fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  camila: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Parceria e presença',
    galleryLabels: ['Retrato fictício', 'Livros', 'Viagem', 'Culinária'],
    heightCm: 165, education: 'Pedagogia', pronouns: 'Ela/dela', languages: ['Português', 'Espanhol'],
    secretTalent: 'Lembrar detalhes de boas histórias', family: 'Família é prioridade',
    loveLanguage: 'Palavras de afirmação', educationLevel: 'Pós-graduação', communicationStyle: 'Direta, com carinho',
    physicalActivity: 'Caminhadas regulares', drinking: 'Raramente', smoking: 'Não fumo', socialMedia: 'Prefiro conversar pessoalmente',
    music: { title: 'Caderno de Viagem', artist: 'Banda fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  beatriz: {
    lookingForLabel: 'Conhecer com calma', lookingForChip: 'Sem pressa, com intenção',
    galleryLabels: ['Retrato fictício', 'Trilha', 'Cinema', 'Tecnologia'],
    heightCm: 170, education: 'Estatística', pronouns: 'Ela/dela', languages: ['Português', 'Inglês'],
    secretTalent: 'Encontrar trilhas pouco conhecidas', family: 'Ainda estou decidindo',
    loveLanguage: 'Atos de serviço', educationLevel: 'Graduação completa', communicationStyle: 'Observo primeiro, converso depois',
    physicalActivity: 'Trilhas e corrida leve', drinking: 'Socialmente', smoking: 'Não fumo', socialMedia: 'Uso para fotografia',
    music: { title: 'Horizonte Aberto', artist: 'Projeto fictício', note: 'Conceito visual, sem áudio protegido.' },
  },
  larissa: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Reciprocidade',
    galleryLabels: ['Retrato fictício', 'Mar', 'Família', 'Música'],
    heightCm: 166, education: 'Enfermagem', pronouns: 'Ela/dela', languages: ['Português'],
    secretTalent: 'Fazer qualquer ambiente ficar acolhedor', family: 'Quero uma relação estável',
    loveLanguage: 'Toque e presença', educationLevel: 'Graduação completa', communicationStyle: 'Escuta antes de responder',
    physicalActivity: 'Pilates', drinking: 'Não bebo', smoking: 'Não fumo', socialMedia: 'Uso pouco',
    music: { title: 'Casa e Mar', artist: 'Voz fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  ines: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Projeto de vida',
    galleryLabels: ['Retrato fictício', 'Lisboa', 'Arquitetura', 'Livros'],
    heightCm: 172, education: 'Arquitetura e Urbanismo', pronouns: 'Ela/dela', languages: ['Português', 'Inglês', 'Espanhol'],
    secretTalent: 'Desenhar mapas de memória', family: 'Aberta a construir família',
    loveLanguage: 'Tempo de qualidade', educationLevel: 'Mestrado', communicationStyle: 'Profunda e bem-humorada',
    physicalActivity: 'Ioga e caminhada', drinking: 'Socialmente', smoking: 'Não fumo', socialMedia: 'Portfólio e viagens',
    music: { title: 'Rua de Pedra', artist: 'Duo fictício', note: 'Conceito visual, sem áudio protegido.' },
  },
  sofia: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Intenção clara',
    galleryLabels: ['Retrato fictício', 'Setup', 'Anime', 'Madri'],
    heightCm: 169, education: 'Engenharia de Software', pronouns: 'Ela/dela', languages: ['Espanhol', 'Português', 'Inglês'],
    secretTalent: 'Resolver bugs ouvindo trilha de anime', family: 'Conversar sobre o futuro com calma',
    loveLanguage: 'Palavras de afirmação', educationLevel: 'Graduação completa', communicationStyle: 'Objetiva e gentil',
    physicalActivity: 'Academia 3x por semana', drinking: 'Raramente', smoking: 'Não fumo', socialMedia: 'Comunidades de tecnologia',
    music: { title: 'Código e Café', artist: 'Artista fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  julia: {
    lookingForLabel: 'Conhecer com calma', lookingForChip: 'Criar raízes',
    galleryLabels: ['Retrato fictício', 'Cinema', 'Praia', 'Reportagem'],
    heightCm: 167, education: 'Jornalismo', pronouns: 'Ela/dela', languages: ['Português', 'Inglês'],
    secretTalent: 'Fazer perguntas que rendem boas conversas', family: 'Ainda não sei',
    loveLanguage: 'Tempo de qualidade', educationLevel: 'Graduação completa', communicationStyle: 'Curiosa e espontânea',
    physicalActivity: 'Dança', drinking: 'Socialmente', smoking: 'Não fumo', socialMedia: 'Uso para trabalho e cultura',
    music: { title: 'Cidade em Movimento', artist: 'Banda fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  fernanda: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Paz e compromisso',
    galleryLabels: ['Retrato fictício', 'Cozinha', 'Viagem', 'Família'],
    heightCm: 164, education: 'Administração', pronouns: 'Ela/dela', languages: ['Português', 'Inglês'],
    secretTalent: 'Criar receitas com o que tem na geladeira', family: 'Valorizo família e estabilidade',
    loveLanguage: 'Atos de serviço', educationLevel: 'Pós-graduação', communicationStyle: 'Clara e acolhedora',
    physicalActivity: 'Musculação leve', drinking: 'Socialmente', smoking: 'Não fumo', socialMedia: 'Uso para o negócio',
    music: { title: 'Mesa Posta', artist: 'Voz fictícia', note: 'Conceito visual, sem áudio protegido.' },
  },
  akiko: {
    lookingForLabel: 'Amizade primeiro', lookingForChip: 'Conhecer culturas',
    galleryLabels: ['Retrato fictício', 'Ilustração', 'Café', 'Tóquio'],
    heightCm: 160, education: 'Artes Visuais', pronouns: 'Ela/dela', languages: ['Japonês', 'Inglês', 'Português básico'],
    secretTalent: 'Desenhar personagens em guardanapos', family: 'Prefiro conhecer com calma',
    loveLanguage: 'Presentes simbólicos', educationLevel: 'Graduação completa', communicationStyle: 'Gentil e paciente',
    physicalActivity: 'Alongamento e caminhada', drinking: 'Não bebo', smoking: 'Não fumo', socialMedia: 'Arte e ilustração',
    music: { title: 'Papel e Chuva', artist: 'Projeto fictício', note: 'Conceito visual, sem áudio protegido.' },
  },
  clara: {
    lookingForLabel: 'Relacionamento sério', lookingForChip: 'Parceria madura',
    galleryLabels: ['Retrato fictício', 'Livros', 'Praia', 'Cinema'],
    heightCm: 171, education: 'Psicologia', pronouns: 'Ela/dela', languages: ['Português', 'Inglês'],
    secretTalent: 'Perceber quando alguém precisa de uma pausa', family: 'Quero construir com maturidade',
    loveLanguage: 'Escuta e presença', educationLevel: 'Especialização', communicationStyle: 'Escuta ativa',
    physicalActivity: 'Natação', drinking: 'Raramente', smoking: 'Não fumo', socialMedia: 'Uso com limites',
    music: { title: 'Vínculo Calmo', artist: 'Duo fictício', note: 'Conceito visual, sem áudio protegido.' },
  },
};

const extraInterests = [
  'amor próprio', 'podcasts', 'cinema', 'comida de rua', 'tours gastronômicos',
  'natureza', 'arte', 'humor', 'planos de domingo', 'conversa profunda',
];

const zodiacSigns = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio'];
const petPreferences = ['Tenho cachorro', 'Tenho gato', 'Amo pets', 'Não tenho pets', 'Quero ter pet'];

export const mockProfiles: Profile[] = mockProfileBases.map((profile, index) => ({
  ...profile,
  interests: Array.from(new Set([
    ...profile.interests,
    ...extraInterests.slice(index % 4, (index % 4) + 6),
  ])),
  presentation: {
    ...presentationDetails[profile.id],
    zodiac: zodiacSigns[index % zodiacSigns.length],
    pets: petPreferences[index % petPreferences.length],
  },
}));


export const mockReplies = [
  'Oi! Gostei do seu perfil. O que você mais valoriza em uma relação séria?',
  'Que bom dar match com você. Como foi seu dia?',
  'Também gosto de conversar com calma e intenção. Me conta um plano que você quer realizar.',
  'Achei interessante termos interesses em comum. Qual deles você mais curte?',
];

export function openingMessages(matchId: string, profileName: string): Message[] {
  return [
    {
      id: `${matchId}-welcome`,
      matchId,
      sender: 'them',
      text: `Oi, sou ${profileName}. Que bom que demos match!`,
      createdAt: new Date().toISOString(),
    },
  ];
}
