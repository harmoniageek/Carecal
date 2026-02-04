
import { PlayerStats, Quest, MaterialReward } from './types';

export const BASE_QUESTS = [
  { id: 'pushups', name: 'FLEXÕES', baseCount: 10, unit: 'reps' },
  { id: 'situps', name: 'ABDOMINAIS', baseCount: 10, unit: 'reps' },
  { id: 'squats', name: 'AGACHAMENTOS', baseCount: 10, unit: 'reps' },
  { id: 'run', name: 'CORRIDA DIÁRIA', baseCount: 1, unit: 'km' },
];

export const ALTERNATIVE_QUESTS = [
  // Físicas Alternativas
  "Fazer 90 segundos de prancha 5 vezes",
  
  // Românticas / Fofas
  "Envie uma foto do seu sorriso agora mesmo para ele(a)",
  "Dê um beijo de 1 minuto bem apaixonado",
  "Dê um abraço apertado de pelo menos 30 segundos",
  "Diga 'Eu te amo' no ouvido com voz de desejo",
  "Mande um áudio de 30 segundos dizendo o que mais ama nele(a)",
  "Faça um cafuné ou massagem nos pés por 5 minutos",
  "Envie uma música que lembre vocês dois agora",
  
  // Picantes (+18)
  "Envie um 'nude' ou foto provocante agora ☠️",
  "Mande um texto descrevendo exatamente o que quer fazer na cama hoje",
  "Dê um beijo de língua de 2 minutos sem parar",
  "Mande um vídeo curto (5s) fazendo um olhar ou gesto provocante",
  "Fique apenas de roupa íntima na frente dele(a) por 1 minuto",
  "Dê 3 mordidas leves em lugares 'estratégicos' do corpo dele(a)",
  "Sussurre um desejo proibido que você nunca contou",
  "Faça 2 minutos de preliminares intensas agora",
  "Envie uma foto da sua peça de roupa íntima favorita",
  "Tire uma peça de roupa e deixe ele(a) escolher qual",
];

export const QUEST_WINDOW = 24 * 60 * 60 * 1000; // 24 horas

export const MATERIALS: MaterialReward[] = [
  { 
    id: 'bronze', 
    name: 'RATO DE BRONZE', 
    rarity: 'Básica', 
    chance: 0.40, 
    color: '#cd7f32',
    image: 'https://i.ibb.co/8nLCcf4G/rato-bronze.png' 
  },
  { 
    id: 'prata', 
    name: 'RATO DE PRATA', 
    rarity: 'Comum', 
    chance: 0.25, 
    color: '#e9ecef',
    image: 'https://i.ibb.co/x8GPR4tM/rato-prata.png'
  },
  { 
    id: 'ouro', 
    name: 'RATO DE OURO', 
    rarity: 'Incomum', 
    chance: 0.15, 
    color: '#FFD700',
    image: 'https://i.ibb.co/kgGSwRfT/rato-ouro.png'
  },
  { 
    id: 'diamante', 
    name: 'RATO DE DIAMANTE', 
    rarity: 'Raro', 
    chance: 0.10, 
    color: '#00d4ff',
    image: 'https://i.ibb.co/WN0F2xH6/rato-diamante.png'
  },
  { 
    id: 'esmeralda', 
    name: 'RATO DE ESMERALDA', 
    rarity: 'Épico', 
    chance: 0.08, 
    color: '#2ecc71',
    image: 'https://i.ibb.co/SwFczR7T/rato-esmeralda.png'
  },
  { 
    id: 'rubi', 
    name: 'RATO DE RUBI', 
    rarity: 'Lendário', 
    chance: 0.019, 
    color: '#e74c3c',
    image: 'https://i.ibb.co/r2BGcQ43/rato-rubi.png'
  },
  { 
    id: 'careca_ovudo', 
    name: 'CARECA OVUDO', 
    rarity: 'MÍTICO', 
    chance: 0.001, 
    color: '#ffd700',
    image: 'https://i.ibb.co/PZkd459L/careca-ovudo.png'
  },
];

export const ROLL_COST = 20;
export const LEVEL_UP_COINS = 100;

export const getRankForLevel = (level: number): string => {
  if (level >= 80) return 'Rank-S';
  if (level >= 60) return 'Rank-A';
  if (level >= 40) return 'Rank-B';
  if (level >= 25) return 'Rank-C';
  if (level >= 10) return 'Rank-D';
  return 'Rank-E';
};
