import { motion } from 'framer-motion';
import {
  Flame,
  ShieldAlert,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CLUTCH_THRESHOLD,
  FACTION_CONFIG,
  FACTIONS,
  TOTAL_UNITS,
} from '../constants/factions';
import type {
  Faction,
  FactionCounts,
  GamePhase,
  SimSpeed,
} from '../types/game';

interface LiveHudProps {
  counts: FactionCounts;
  phase: GamePhase;
  playerFaction: Faction | null;
  elapsedSeconds: number;
  speed: SimSpeed;
  muted: boolean;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
}

export function LiveHud({
  counts,
  phase,
  playerFaction,
  elapsedSeconds,
  speed,
  muted,
  onToggleSpeed,
  onToggleMute,
}: LiveHudProps) {
  const totalAlive = Math.max(
    1,
    counts.rock + counts.paper + counts.scissors,
  );
  const playerCount = playerFaction ? counts[playerFaction] : null;
  const isClutchDanger =
    phase === 'running' &&
    playerCount !== null &&
    playerCount > 0 &&
    playerCount <= CLUTCH_THRESHOLD;

  return (
    <header className="w-full rounded-2xl border border-slate-800/80 bg-slate-900/70 p-3.5 sm:p-4 backdrop-blur-xl shadow-lg shadow-black/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Live Faction Counters */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {FACTIONS.map((factionId) => {
            const config = FACTION_CONFIG[factionId];
            const Icon = config.icon;
            const count = counts[factionId];
            const isPlayerPick = playerFaction === factionId;
            const isEliminated = count === 0;

            return (
              <div
                key={factionId}
                className={`relative flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-all duration-200 ${
                  isPlayerPick
                    ? `${config.activeBorderClass} ${config.bgSoftClass}`
                    : 'border-slate-800 bg-slate-950/60'
                } ${isEliminated ? 'opacity-45' : 'opacity-100'}`}
              >
                <Icon className={`h-4 w-4 ${config.textClass}`} />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                    {config.name}
                  </span>
                  <motion.span
                    key={count}
                    initial={{ scale: 1.22, y: -1 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                    className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                      isEliminated ? 'text-slate-500' : 'text-slate-100'
                    }`}
                  >
                    {count}
                  </motion.span>
                </div>
                {isPlayerPick && (
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${config.pillClass}`}
                  >
                    Pick
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Status, Timer, Speed & Sound Controls */}
        <div className="flex items-center gap-2 ml-auto">
          {isClutchDanger && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="hidden md:flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-300"
            >
              <Flame className="h-3.5 w-3.5 animate-pulse text-amber-400" />
              <span>CLUTCH ZONE</span>
            </motion.div>
          )}

          {phase === 'running' && playerCount === 0 && (
            <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
              <span>CONVERTED</span>
            </div>
          )}

          {/* Match Timer */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-mono text-slate-300 tabular-nums">
            <Swords className="h-3.5 w-3.5 text-slate-400" />
            <span>{elapsedSeconds.toFixed(1)}s</span>
          </div>

          {/* 1x / 2x Speed Toggle */}
          <button
            type="button"
            onClick={onToggleSpeed}
            aria-label={`Simulation speed ${speed}x`}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              speed === 2
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            <Zap
              className={`h-3.5 w-3.5 ${
                speed === 2 ? 'text-cyan-400' : 'text-slate-400'
              }`}
            />
            <span className="font-mono">{speed}x</span>
          </button>

          {/* Mute Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className={`flex items-center justify-center rounded-xl border p-2 transition-colors cursor-pointer ${
              muted
                ? 'border-slate-800 bg-slate-950/70 text-slate-500 hover:text-slate-300'
                : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            )}
          </button>
        </div>
      </div>

      {/* Segmented Population Progress Bar */}
      <div className="mt-3">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-950 p-0.5 ring-1 ring-slate-800/90">
          {FACTIONS.map((factionId) => {
            const config = FACTION_CONFIG[factionId];
            const pct = (counts[factionId] / totalAlive) * 100;
            return (
              <div
                key={factionId}
                style={{ width: `${pct}%` }}
                className={`h-full transition-[width] duration-200 ease-out first:rounded-l-full last:rounded-r-full ${config.barClass}`}
                title={`${config.name}: ${counts[factionId]} / ${TOTAL_UNITS}`}
              />
            );
          })}
        </div>
      </div>
    </header>
  );
}
