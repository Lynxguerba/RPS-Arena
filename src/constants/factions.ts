import type { LucideIcon } from 'lucide-react';
import { Mountain, Scissors, Scroll } from 'lucide-react';
import type { Faction } from '../types/game';

export interface FactionConfig {
  id: Faction;
  name: string;
  prey: Faction;
  predator: Faction;
  icon: LucideIcon;
  color: string;
  lightColor: string;
  glowColor: string;
  badgeFill: string;
  badgeStroke: string;
  confettiColors: string[];
  /** Tailwind styling tokens for HUD and cards */
  textClass: string;
  borderClass: string;
  activeBorderClass: string;
  bgSoftClass: string;
  barClass: string;
  glowShadowClass: string;
  pillClass: string;
}

export const FACTIONS: readonly Faction[] = ['rock', 'paper', 'scissors'] as const;

export const UNITS_PER_FACTION = 15;
export const TOTAL_UNITS = UNITS_PER_FACTION * FACTIONS.length;
export const CLUTCH_THRESHOLD = 3;

export const FACTION_CONFIG: Record<Faction, FactionConfig> = {
  rock: {
    id: 'rock',
    name: 'Rock',
    prey: 'scissors',
    predator: 'paper',
    icon: Mountain,
    color: '#f59e0b',
    lightColor: '#fcd34d',
    glowColor: 'rgba(245, 158, 11, 0.55)',
    badgeFill: 'rgba(245, 158, 11, 0.16)',
    badgeStroke: '#fbbf24',
    confettiColors: ['#f59e0b', '#fbbf24', '#fef3c7', '#d97706'],
    textClass: 'text-amber-400',
    borderClass: 'border-amber-500/25',
    activeBorderClass: 'border-amber-400/80',
    bgSoftClass: 'bg-amber-500/10',
    barClass: 'bg-gradient-to-r from-amber-500 to-amber-400',
    glowShadowClass: 'shadow-[0_0_28px_-6px_rgba(245,158,11,0.55)]',
    pillClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  paper: {
    id: 'paper',
    name: 'Paper',
    prey: 'rock',
    predator: 'scissors',
    icon: Scroll,
    color: '#06b6d4',
    lightColor: '#67e8f9',
    glowColor: 'rgba(6, 182, 212, 0.55)',
    badgeFill: 'rgba(6, 182, 212, 0.16)',
    badgeStroke: '#22d3ee',
    confettiColors: ['#06b6d4', '#22d3ee', '#cffafe', '#0891b2'],
    textClass: 'text-cyan-400',
    borderClass: 'border-cyan-500/25',
    activeBorderClass: 'border-cyan-400/80',
    bgSoftClass: 'bg-cyan-500/10',
    barClass: 'bg-gradient-to-r from-cyan-500 to-sky-400',
    glowShadowClass: 'shadow-[0_0_28px_-6px_rgba(6,182,212,0.55)]',
    pillClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  scissors: {
    id: 'scissors',
    name: 'Scissors',
    prey: 'paper',
    predator: 'rock',
    icon: Scissors,
    color: '#f43f5e',
    lightColor: '#fda4af',
    glowColor: 'rgba(244, 63, 94, 0.55)',
    badgeFill: 'rgba(244, 63, 94, 0.16)',
    badgeStroke: '#fb7185',
    confettiColors: ['#f43f5e', '#fb7185', '#ffe4e6', '#e11d48'],
    textClass: 'text-rose-400',
    borderClass: 'border-rose-500/25',
    activeBorderClass: 'border-rose-400/80',
    bgSoftClass: 'bg-rose-500/10',
    barClass: 'bg-gradient-to-r from-rose-500 to-pink-400',
    glowShadowClass: 'shadow-[0_0_28px_-6px_rgba(244,63,94,0.55)]',
    pillClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
};
