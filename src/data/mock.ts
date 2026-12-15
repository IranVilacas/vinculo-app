import type { CurrentUser, Message, Profile } from '../domain/types';

export const currentUserMock: CurrentUser = {
  id: 'me',
  name: 'Iran',
  age: 30,
  bio: 'Busco uma relação séria, com respeito, conversa boa e planos em comum.',
  intention: 'relacionamento-serio',
  interests: ['tecnologia', 'anime', 'música', 'praia', 'viagens'],
  location: { city: 'Rio das Ostras', state: 'RJ', country: 'Brasil' },
};

export const mockProfiles: Profile[] = [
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
