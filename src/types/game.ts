export type Faction = 'rock' | 'paper' | 'scissors';

export type GamePhase = 'selecting' | 'running' | 'finished';

export type SimSpeed = 1 | 2;

export type FactionCounts = Record<Faction, number>;

export interface Entity {
  id: number;
  faction: Faction;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  pulseOffset: number;
  flashTimer: number;
  convertCooldown: number;
  captures: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface MatchStats {
  winningFaction: Faction | null;
  playerFaction: Faction | null;
  playerWon: boolean;
  isClutchWin: boolean;
  durationSeconds: number;
  lowestCounts: FactionCounts;
  peakCounts: FactionCounts;
  captures: FactionCounts;
  lowestPlayerCount: number;
  peakDeficit: number;
  winnerCount: number;
  totalConversions: number;
}

export interface SimulationState {
  width: number;
  height: number;
  phase: GamePhase;
  playerFaction: Faction | null;
  entities: Entity[];
  particles: Particle[];
  shockwaves: ShockwaveRing[];
  counts: FactionCounts;
  lowestCounts: FactionCounts;
  peakCounts: FactionCounts;
  captures: FactionCounts;
  lowestPlayerCount: number;
  peakDeficit: number;
  totalConversions: number;
  elapsedSeconds: number;
  twoFactionTimer: number;
  winningFaction: Faction | null;
}

export interface HudSnapshot {
  phase: GamePhase;
  counts: FactionCounts;
  elapsedSeconds: number;
  lowestPlayerCount: number;
  stats: MatchStats | null;
}
