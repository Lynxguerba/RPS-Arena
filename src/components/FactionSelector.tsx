import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import { FACTION_CONFIG, FACTIONS } from '../constants/factions';
import type { Faction, GamePhase } from '../types/game';

interface FactionSelectorProps {
  selectedFaction: Faction | null;
  phase: GamePhase;
  onSelectFaction: (faction: Faction) => void;
  onStartBattle: () => void;
  onResetMatch: () => void;
}

export function FactionSelector({
  selectedFaction,
  phase,
  onSelectFaction,
  onStartBattle,
  onResetMatch,
}: FactionSelectorProps) {
  const isSelecting = phase === 'selecting';
  const canStart = isSelecting && selectedFaction !== null;

  return (
    <section
      aria-label="Faction prediction and match controls"
      className="w-full rounded-2xl border border-slate-800/80 bg-slate-900/70 p-3.5 sm:p-4 backdrop-blur-xl shadow-lg shadow-black/30"
    >
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-stretch">
        {/* Three Glassmorphic Faction Cards */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
          {FACTIONS.map((factionId) => {
            const config = FACTION_CONFIG[factionId];
            const preyConfig = FACTION_CONFIG[config.prey];
            const predConfig = FACTION_CONFIG[config.predator];
            const Icon = config.icon;
            const isSelected = selectedFaction === factionId;
            const isDimmed = !isSelecting && !isSelected;

            return (
              <motion.button
                key={factionId}
                type="button"
                disabled={!isSelecting}
                onClick={() => onSelectFaction(factionId)}
                whileHover={isSelecting ? { y: -2, scale: 1.015 } : undefined}
                whileTap={isSelecting ? { scale: 0.985 } : undefined}
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                className={`group relative flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                  isSelecting ? 'cursor-pointer' : 'cursor-default'
                } ${
                  isSelected
                    ? `border-transparent bg-slate-900/95 ${config.glowShadowClass}`
                    : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900/70'
                } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
              >
                {/* Shared layoutId active selection ring */}
                {isSelected && (
                  <motion.div
                    layoutId="active-faction-ring"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`pointer-events-none absolute inset-0 rounded-xl border-2 ${config.activeBorderClass} bg-gradient-to-br from-white/[0.04] to-transparent`}
                  />
                )}

                {/* Icon Badge */}
                <div
                  className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${config.borderClass} ${config.bgSoftClass}`}
                >
                  <Icon className={`h-5 w-5 ${config.textClass}`} />
                </div>

                {/* Text & Matchup Info */}
                <div className="relative z-10 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm sm:text-base font-bold text-slate-100">
                      {config.name}
                    </span>
                    {isSelected && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${config.pillClass}`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{isSelecting ? 'Picked' : 'Locked'}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Swords className="h-3 w-3 text-emerald-400" />
                      <span>
                        Beats{' '}
                        <strong className={preyConfig.textClass}>
                          {preyConfig.name}
                        </strong>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldAlert className="h-3 w-3 text-rose-400" />
                      <span>
                        Fears{' '}
                        <strong className={predConfig.textClass}>
                          {predConfig.name}
                        </strong>
                      </span>
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Action Buttons Dock */}
        <div className="flex flex-row gap-2.5 lg:w-56 lg:flex-col lg:justify-center">
          <motion.button
            type="button"
            disabled={!canStart}
            onClick={onStartBattle}
            whileHover={canStart ? { scale: 1.02 } : undefined}
            whileTap={canStart ? { scale: 0.98 } : undefined}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              canStart
                ? 'cursor-pointer bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-sky-400'
                : 'cursor-not-allowed border border-slate-800 bg-slate-950/60 text-slate-500'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {phase === 'running'
                ? 'Battle Live'
                : phase === 'finished'
                  ? 'Match Ended'
                  : 'Start Battle'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            onClick={onResetMatch}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-slate-300" />
            <span>Reset / New Match</span>
          </motion.button>
        </div>
      </div>
    </section>
  );
}
