
export interface Quest {
  id: string;
  name: string;
  baseCount: number;
  unit: string;
  currentCount: number;
  completed: boolean;
}

export interface PlayerStats {
  level: number;
  xp: number;
  maxXp: number;
  streak: number;
  name: string;
  rank: string;
  lastUpdate: number;
  isPenaltyActive: boolean;
  profileImage: string | null;
  hadRecentPenalty: boolean;
  carecaCoins: number;
  inventory: Record<string, number>;
}

export enum Rank {
  E = 'Rank-E',
  D = 'Rank-D',
  C = 'Rank-C',
  B = 'Rank-B',
  A = 'Rank-A',
  S = 'Rank-S',
}

export interface MaterialReward {
  id: string;
  name: string;
  rarity: 'Básica' | 'Comum' | 'Incomum' | 'Raro' | 'Épico' | 'Lendário' | 'MÍTICO';
  chance: number;
  color: string;
  image?: string;
}
