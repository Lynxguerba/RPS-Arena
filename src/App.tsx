import { useCallback, useRef, useState } from 'react';
import { Swords } from 'lucide-react';
import { ArenaCanvas } from './components/ArenaCanvas';
import { FactionSelector } from './components/FactionSelector';
import { LiveHud } from './components/LiveHud';
import { ResultModal } from './components/ResultModal';
import { UNITS_PER_FACTION } from './constants/factions';
import { createSimulation } from './engine/simulation';
import { soundEngine } from './engine/sound';
import type {
  Faction,
  FactionCounts,
  GamePhase,
  HudSnapshot,
  MatchStats,
  SimSpeed,
  SimulationState,
} from './types/game';

const INITIAL_COUNTS: FactionCounts = {
  rock: UNITS_PER_FACTION,
  paper: UNITS_PER_FACTION,
  scissors: UNITS_PER_FACTION,
};

export function App() {
  const simRef = useRef<SimulationState | null>(null);
  if (simRef.current === null) {
    simRef.current = createSimulation(null);
  }
  const activeSimRef = simRef as React.MutableRefObject<SimulationState>;

  const [selectedFaction, setSelectedFaction] = useState<Faction | null>(null);
  const [phase, setPhase] = useState<GamePhase>('selecting');
  const [counts, setCounts] = useState<FactionCounts>(INITIAL_COUNTS);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [muted, setMuted] = useState(false);
  const [matchStats, setMatchStats] = useState<MatchStats | null>(null);

  const handleSelectFaction = useCallback(
    (faction: Faction) => {
      if (activeSimRef.current.phase !== 'selecting') return;
      soundEngine.unlock();
      soundEngine.playSelect();
      activeSimRef.current.playerFaction = faction;
      setSelectedFaction(faction);
    },
    [activeSimRef],
  );

  const handleStartBattle = useCallback(() => {
    if (
      activeSimRef.current.phase !== 'selecting' ||
      selectedFaction === null
    ) {
      return;
    }
    soundEngine.unlock();
    soundEngine.playStart();
    activeSimRef.current.playerFaction = selectedFaction;
    activeSimRef.current.phase = 'running';
    setPhase('running');
    setMatchStats(null);
  }, [activeSimRef, selectedFaction]);

  const handleResetMatch = useCallback(() => {
    soundEngine.unlock();
    activeSimRef.current = createSimulation(null);
    setSelectedFaction(null);
    setPhase('selecting');
    setCounts({ ...INITIAL_COUNTS });
    setElapsedSeconds(0);
    setMatchStats(null);
  }, [activeSimRef]);

  const handleToggleSpeed = useCallback(() => {
    soundEngine.unlock();
    setSpeed((prev) => (prev === 1 ? 2 : 1));
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next) {
        soundEngine.unlock();
      }
      return next;
    });
  }, []);

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setCounts(snapshot.counts);
    setElapsedSeconds(snapshot.elapsedSeconds);
    setPhase(snapshot.phase);
  }, []);

  const handleElimination = useCallback((predator: Faction) => {
    soundEngine.playHit(predator);
  }, []);

  const handleMatchFinish = useCallback((snapshot: HudSnapshot) => {
    setCounts(snapshot.counts);
    setElapsedSeconds(snapshot.elapsedSeconds);
    setPhase('finished');
    setMatchStats(snapshot.stats);

    if (snapshot.stats) {
      if (snapshot.stats.playerWon) {
        soundEngine.playVictory(snapshot.stats.isClutchWin);
      } else {
        soundEngine.playDefeat();
      }
    }
  }, []);

  return (
    <div className="arena-backdrop min-h-dvh w-full flex flex-col items-center justify-center px-3 py-3 sm:px-6 sm:py-5">
      <div className="w-full max-w-[min(920px,max(340px,calc((100dvh-290px)*16/9)))] flex flex-col gap-3">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-400 shadow-sm shadow-cyan-500/20">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white leading-none">
                RPS Arena
              </h1>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400">
                Autonomous Faction Survival Simulation
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-slate-400">
            <span
              className={`h-2 w-2 rounded-full ${
                phase === 'running'
                  ? 'bg-emerald-400 animate-pulse'
                  : phase === 'finished'
                    ? 'bg-amber-400'
                    : 'bg-cyan-400'
              }`}
            />
            <span>
              {phase === 'selecting'
                ? 'Prediction Phase'
                : phase === 'running'
                  ? 'Simulation Live'
                  : 'Match Complete'}
            </span>
          </div>
        </div>

        {/* Top HUD Bar */}
        <LiveHud
          counts={counts}
          phase={phase}
          playerFaction={selectedFaction}
          elapsedSeconds={elapsedSeconds}
          speed={speed}
          muted={muted}
          onToggleSpeed={handleToggleSpeed}
          onToggleMute={handleToggleMute}
        />

        {/* Center 60 FPS Battle Arena */}
        <ArenaCanvas
          simRef={activeSimRef}
          phase={phase}
          playerFaction={selectedFaction}
          speed={speed}
          onHudUpdate={handleHudUpdate}
          onElimination={handleElimination}
          onMatchFinish={handleMatchFinish}
        />

        {/* Bottom Control Dock */}
        <FactionSelector
          selectedFaction={selectedFaction}
          phase={phase}
          onSelectFaction={handleSelectFaction}
          onStartBattle={handleStartBattle}
          onResetMatch={handleResetMatch}
        />
      </div>

      {/* Animated Post-Match Summary Modal */}
      <ResultModal stats={matchStats} onPlayAgain={handleResetMatch} />
    </div>
  );
}

export default App;
