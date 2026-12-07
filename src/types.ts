export const POSITIONS = [
  'GK',
  'CB',
  'LB',
  'RB',
  'CM',
  'CAM',
  'CDM',
  'RM',
  'LM',
  'CF',
  'RW',
  'LW',
] as const;

export type Position = (typeof POSITIONS)[number];

export const DEFENSIVE_POSITIONS: Position[] = ['GK', 'CB', 'LB', 'RB'];

export type ClubTheme =
  | 'crimson-obsidian'
  | 'ember-gold'
  | 'steel-blood'
  | 'pitch-emerald'
  | 'imperial-parchment';

export interface ThemeOption {
  id: ClubTheme;
  name: string;
  description: string;
  canvas: string;
  surface: string;
  accent: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'crimson-obsidian',
    name: 'Crimson Obsidian',
    description: 'Signature Dragons FC dark obsidian and blood crimson',
    canvas: '#09090b',
    surface: '#121216',
    accent: '#dc2626',
  },
  {
    id: 'ember-gold',
    name: 'Ember & Gold',
    description: 'Charcoal night with championship gold highlights',
    canvas: '#0b0908',
    surface: '#151210',
    accent: '#d97706',
  },
  {
    id: 'steel-blood',
    name: 'Steel & Ruby',
    description: 'Midnight slate steel paired with ruby crimson',
    canvas: '#0a0f18',
    surface: '#121a28',
    accent: '#e11d48',
  },
  {
    id: 'pitch-emerald',
    name: 'Floodlit Turf',
    description: 'Night stadium pitch green and deep forest slate',
    canvas: '#07100c',
    surface: '#0e1c15',
    accent: '#059669',
  },
  {
    id: 'imperial-parchment',
    name: 'Matchday Light',
    description: 'Crisp editorial parchment light mode with crimson ink',
    canvas: '#f6f5f1',
    surface: '#ffffff',
    accent: '#b91c1c',
  },
];

export interface ClubSettings {
  name: string;
  slogan: string;
  estDate: string;
  homeGround: string;
  logoUrl: string;
  theme: ClubTheme;
  trophiesManual: {
    first: number;
    second: number;
    third: number;
  };
}

export interface PlayerBaseStats {
  goals: number;
  assists: number;
  gamesPlayed: number;
  hatTricks: number;
  motm: number;
  penaltiesScored: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
}

export type LeadershipRole = 'none' | 'captain' | 'vice_captain';

export interface Player {
  id: string;
  name: string;
  age: number;
  positions: Position[];
  jerseyNumber: number;
  leadershipRole?: LeadershipRole;
  photoUrl?: string;
  baseStats: PlayerBaseStats;
  createdAt: string;
}

export interface PlayerComputedStats extends PlayerBaseStats {
  maxGoalsInGame: number;
  maxAssistsInGame: number;
}

export interface PlayerWithStats extends Player {
  stats: PlayerComputedStats;
}

export type MatchScope = 'external' | 'interclub';

export interface MatchGoal {
  id: string;
  teamSide: 'home' | 'away';
  playerId: string;
  playerName: string;
  isPenalty: boolean;
  assistPlayerId?: string;
  assistPlayerName?: string;
  minute?: number;
}

export interface PenaltyShootoutKick {
  id: string;
  teamSide: 'home' | 'away';
  playerId?: string;
  playerName: string;
  scored: boolean;
}

export interface MatchCardEvent {
  id: string;
  playerId: string;
  playerName: string;
  cardType: 'yellow' | 'red';
}

export interface MatchRecord {
  id: string;
  gameNumber: number;
  date: string;
  matchScope: MatchScope;
  teamAName: string;
  teamBName: string;
  tournamentId?: string;
  tournamentName?: string;
  stageLabel?: string;
  homeScore: number;
  awayScore: number;
  decidedByPenalties: boolean;
  penaltyWinnerSide?: 'home' | 'away';
  penaltyShootout: PenaltyShootoutKick[];
  goals: MatchGoal[];
  cards: MatchCardEvent[];
  lineupPlayerIds: string[];
  cleanSheetPlayerIds: string[];
  motmPlayerId?: string;
  motmPlayerName?: string;
  notes?: string;
}

export type TournamentFormat =
  | 'single_series'
  | 'tri_series'
  | 'league'
  | 'knockout'
  | 'group_knockout';

export interface OtherTournamentFixture {
  id: string;
  date: string;
  stageLabel: string;
  teamAName: string;
  teamBName: string;
  scoreA: number;
  scoreB: number;
  decidedByPenalties?: boolean;
  penaltyWinnerSide?: 'home' | 'away';
}

export interface TournamentAwards {
  motsPlayerId?: string;
  motsPlayerName?: string;
  mostGoalsPlayerId?: string;
  mostGoalsPlayerName?: string;
  mostAssistsPlayerId?: string;
  mostAssistsPlayerName?: string;
  bestKeeperPlayerId?: string;
  bestKeeperPlayerName?: string;
  bestDefenderPlayerId?: string;
  bestDefenderPlayerName?: string;
}

export interface Tournament {
  id: string;
  name: string;
  format: TournamentFormat;
  scope: MatchScope;
  teams: string[];
  status: 'ongoing' | 'completed';
  startDate: string;
  clubPlacement?: '1st' | '2nd' | '3rd' | 'participated';
  otherFixtures: OtherTournamentFixture[];
  awards: TournamentAwards;
}

export type FineReason =
  | 'yellow_card'
  | 'red_card'
  | 'inappropriate_behavior'
  | 'no_show';

export const FINE_AMOUNTS: Record<FineReason, number> = {
  yellow_card: 50,
  red_card: 100,
  inappropriate_behavior: 100,
  no_show: 200,
};

export const FINE_LABELS: Record<FineReason, string> = {
  yellow_card: 'Yellow Card',
  red_card: 'Red Card',
  inappropriate_behavior: 'Inappropriate Behavior with Teammates',
  no_show: 'Confirmed Yes for Match & Absent',
};

export interface ManualFine {
  id: string;
  playerId: string;
  playerName: string;
  reason: 'inappropriate_behavior' | 'no_show';
  amount: number;
  opponentTeam: string;
  gameNumber: number;
  date: string;
}

export interface ComputedFine {
  id: string;
  playerId: string;
  playerName: string;
  reason: FineReason;
  reasonLabel: string;
  amount: number;
  opponentTeam: string;
  gameNumber: number;
  date: string;
  status: 'pending' | 'paid';
  paidAt?: string;
  isAutoLinked: boolean;
}

export interface NewsPost {
  id: string;
  title: string;
  body: string;
  photoUrl?: string;
  authorName: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderEmail?: string;
  isAdmin: boolean;
  text: string;
  createdAt: string;
}

export interface AccessControl {
  ownerEmail: string;
  authorizedEmails: string[];
}

export interface ClubDatabase {
  settings: ClubSettings;
  players: Player[];
  matches: MatchRecord[];
  tournaments: Tournament[];
  manualFines: ManualFine[];
  paidFines: Record<string, string>;
  news: NewsPost[];
  chat: ChatMessage[];
  accessControl: AccessControl;
}

export interface AuthSession {
  authenticated: boolean;
  email: string | null;
  displayName: string | null;
  isOwner: boolean;
  isAdmin: boolean;
}

export type ActiveSection =
  | 'profile'
  | 'players'
  | 'milestones'
  | 'matches'
  | 'tournaments'
  | 'head-to-head'
  | 'discipline'
  | 'news'
  | 'discord'
  | 'settings'
  | 'access';
