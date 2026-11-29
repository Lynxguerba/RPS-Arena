import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Flame,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { FACTION_CONFIG, UNITS_PER_FACTION } from '../constants/factions';
import type { MatchStats } from '../types/game';

interface ResultModalProps {
  stats: MatchStats | null;
  onPlayAgain: () => void;
}

export function ResultModal({ stats, onPlayAgain }: ResultModalProps) {
  useEffect(() => {
    if (!stats || !stats.playerWon || !stats.winningFaction) return;

    const theme = FACTION_CONFIG[stats.winningFaction];
    const timeouts: number[] = [];

    // Primary celebratory burst
    confetti({
      particleCount: stats.isClutchWin ? 110 : 75,
      spread: 75,
      origin: { y: 0.58 },
      colors: theme.confettiColors,
      disableForReducedMotion: true,
    });

    // Extra side cannons for Clutch Victory or big win
    if (stats.isClutchWin) {
      timeouts.push(
        window.setTimeout(() => {
          confetti({
            particleCount: 55,
            angle: 60,
            spread: 58,
            origin: { x: 0.12, y: 0.65 },
            colors: theme.confettiColors,
            disableForReducedMotion: true,
          });
          confetti({
            particleCount: 55,
            angle: 120,
            spread: 58,
            origin: { x: 0.88, y: 0.65 },
            colors: theme.confettiColors,
            disableForReducedMotion: true,
          });
        }, 220),
      );
    }

    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, [stats]);

  if (!stats) {
    return <AnimatePresence />;
  }

  const winnerTheme = stats.winningFaction
    ? FACTION_CONFIG[stats.winningFaction]
    : null;
  const playerTheme = stats.playerFaction
    ? FACTION_CONFIG[stats.playerFaction]
    : null;

  const WinnerIcon = winnerTheme ? winnerTheme.icon : Trophy;
  const comebackLabel = stats.playerWon
    ? stats.peakDeficit > 0
      ? `-${stats.peakDeficit} deficit`
      : 'Front-runner'
    : `Peak ${
        stats.playerFaction ? stats.peakCounts[stats.playerFaction] : 0
      }/${UNITS_PER_FACTION}`;

  const comebackSub = stats.playerWon
    ? `Lowest: ${stats.lowestPlayerCount} ${
        stats.lowestPlayerCount === 1 ? 'unit' : 'units'
      }`
    : stats.peakDeficit > 0
      ? `Fell -${stats.peakDeficit} behind`
      : 'Overwhelmed early';

  const playerCaptures = stats.playerFaction
    ? stats.captures[stats.playerFaction]
    : 0;

  return (
    <AnimatePresence>
      <motion.div
        key="result-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      >
        <motion.div
          key="result-card"
          initial={{ opacity: 0, scale: 0.9, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-result-title"
          className={`relative w-full max-w-md overflow-hidden rounded-3xl border bg-slate-900/95 p-6 shadow-2xl ${
            stats.playerWon
              ? stats.isClutchWin
                ? 'border-amber-400/60 shadow-amber-500/20'
                : 'border-cyan-400/50 shadow-cyan-500/20'
              : 'border-rose-500/40 shadow-rose-500/15'
          }`}
        >
          {/* Ambient Top Glow */}
          <div
            className={`pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-3xl ${
              stats.playerWon
                ? stats.isClutchWin
                  ? 'bg-amber-500/25'
                  : 'bg-cyan-500/20'
                : 'bg-rose-500/20'
            }`}
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Hero Icon */}
            <motion.div
              initial={{ scale: 0.5, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.05 }}
              className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${
                stats.playerWon
                  ? stats.isClutchWin
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                    : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              {stats.playerWon ? (
                <Trophy className="h-8 w-8" />
              ) : (
                <ShieldAlert className="h-8 w-8" />
              )}
            </motion.div>

            {/* Clutch Victory Callout Badge */}
            {stats.isClutchWin && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.14, type: 'spring', stiffness: 420 }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-amber-500/25 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-200 shadow-lg shadow-amber-500/15"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>CLUTCH VICTORY</span>
                <Flame className="h-3.5 w-3.5 text-orange-300" />
              </motion.div>
            )}

            {/* Headline */}
            <h2
              id="match-result-title"
              className={`mt-3 font-display text-3xl font-bold tracking-tight ${
                stats.playerWon ? 'text-white' : 'text-rose-100'
              }`}
            >
              {stats.playerWon ? 'Victory' : 'Defeat'}
            </h2>

            <p className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-slate-300">
              {winnerTheme && (
                <>
                  <WinnerIcon className={`h-4 w-4 ${winnerTheme.textClass}`} />
                  <span>
                    <strong className={winnerTheme.textClass}>
                      {winnerTheme.name}
                    </strong>{' '}
                    converted the arena ({stats.winnerCount} /{' '}
                    {stats.winnerCount} units)
                  </span>
                </>
              )}
            </p>

            {stats.isClutchWin && playerTheme && (
              <p className="mt-2 text-xs font-medium text-amber-300/90">
                {playerTheme.name} dropped to {stats.lowestPlayerCount}{' '}
                {stats.lowestPlayerCount === 1 ? 'unit' : 'units'} and rallied
                to convert the whole arena.
              </p>
            )}

            {/* Match Stats Grid */}
            <div className="mt-5 grid w-full grid-cols-3 gap-2.5 text-left">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Duration</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-bold text-slate-100 tabular-nums">
                  {stats.durationSeconds.toFixed(1)}s
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {stats.totalConversions} conversions
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
                  <span>Comeback</span>
                </div>
                <div className="mt-1.5 font-mono text-sm font-bold text-slate-100 truncate">
                  {comebackLabel}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                  {comebackSub}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Swords className="h-3.5 w-3.5 text-rose-400" />
                  <span>Captures</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-bold text-slate-100 tabular-nums">
                  {playerCaptures}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                  {playerTheme ? playerTheme.name : 'Faction'}
                </div>
              </div>
            </div>

            {/* Instant Play Again CTA */}
            <motion.button
              type="button"
              onClick={onPlayAgain}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:from-cyan-400 hover:to-sky-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
