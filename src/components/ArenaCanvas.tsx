import { useEffect, useRef } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { FACTION_CONFIG, FACTIONS } from '../constants/factions';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  ENTITY_RADIUS,
  buildMatchStats,
  stepSimulation,
} from '../engine/simulation';
import type {
  Faction,
  GamePhase,
  HudSnapshot,
  SimSpeed,
  SimulationState,
} from '../types/game';

interface ArenaCanvasProps {
  simRef: React.MutableRefObject<SimulationState>;
  phase: GamePhase;
  playerFaction: Faction | null;
  speed: SimSpeed;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onElimination: (predator: Faction) => void;
  onMatchFinish: (snapshot: HudSnapshot) => void;
}

const SPRITE_CANVAS_SIZE = 120;
const BADGE_DRAW_SIZE = ENTITY_RADIUS * 2.4;

function drawLucideVector(ctx: CanvasRenderingContext2D, faction: Faction): void {
  if (faction === 'rock') {
    // Exact lucide-react Mountain path
    const mountain = new Path2D('m8 3 4 8 5-5 5 15H2L8 3z');
    ctx.stroke(mountain);
    return;
  }

  if (faction === 'paper') {
    // Exact lucide-react Scroll paths
    const scrollTop = new Path2D('M19 17V5a2 2 0 0 0-2-2H4');
    const scrollBody = new Path2D(
      'M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3',
    );
    ctx.stroke(scrollTop);
    ctx.stroke(scrollBody);
    return;
  }

  // Exact lucide-react Scissors primitives
  ctx.beginPath();
  ctx.arc(6, 6, 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(6, 18, 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.stroke(new Path2D('M8.12 8.12 12 12'));
  ctx.stroke(new Path2D('M20 4 8.12 15.88'));
  ctx.stroke(new Path2D('M14.8 14.8 20 20'));
}

function createFactionSprite(faction: Faction): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_CANVAS_SIZE;
  canvas.height = SPRITE_CANVAS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const theme = FACTION_CONFIG[faction];
  const center = SPRITE_CANVAS_SIZE / 2;
  const scaleFactor = SPRITE_CANVAS_SIZE / BADGE_DRAW_SIZE;
  const badgeRadius = ENTITY_RADIUS * scaleFactor;

  // Outer radial glow
  const glow = ctx.createRadialGradient(
    center,
    center,
    badgeRadius * 0.4,
    center,
    center,
    center,
  );
  glow.addColorStop(0, theme.glowColor);
  glow.addColorStop(0.55, theme.badgeFill);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center, center, center, 0, Math.PI * 2);
  ctx.fill();

  // Dark inner backing + tinted fill
  ctx.fillStyle = '#090f1d';
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.badgeFill;
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer stroke ring
  ctx.strokeStyle = theme.badgeStroke;
  ctx.lineWidth = 2.1 * scaleFactor;
  ctx.beginPath();
  ctx.arc(center, center, badgeRadius - scaleFactor * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  // Centered Lucide vector icon (24x24 viewBox)
  const iconSize = ENTITY_RADIUS * 1.18 * scaleFactor;
  const iconScale = iconSize / 24;
  ctx.save();
  ctx.translate(center, center);
  ctx.scale(iconScale, iconScale);
  ctx.translate(-12, -12);
  ctx.strokeStyle = theme.lightColor;
  ctx.lineWidth = 2.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawLucideVector(ctx, faction);
  ctx.restore();

  return canvas;
}

export function ArenaCanvas({
  simRef,
  phase,
  playerFaction,
  speed,
  onHudUpdate,
  onElimination,
  onMatchFinish,
}: ArenaCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: ARENA_WIDTH, height: ARENA_HEIGHT, dpr: 1 });
  const spritesRef = useRef<Record<Faction, HTMLCanvasElement> | null>(null);

  const speedRef = useRef<SimSpeed>(speed);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onEliminationRef = useRef(onElimination);
  const onMatchFinishRef = useRef(onMatchFinish);

  speedRef.current = speed;
  onHudUpdateRef.current = onHudUpdate;
  onEliminationRef.current = onElimination;
  onMatchFinishRef.current = onMatchFinish;

  // Build crisp offscreen Lucide icon sprites once
  useEffect(() => {
    const map = {} as Record<Faction, HTMLCanvasElement>;
    for (const f of FACTIONS) {
      map[f] = createFactionSprite(f);
    }
    spritesRef.current = map;
  }, []);

  // ResizeObserver for crisp high-DPI canvas scaling
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateCanvasResolution = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const pixelWidth = Math.round(rect.width * dpr);
      const pixelHeight = Math.round(rect.height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
    };

    updateCanvasResolution();
    const observer = new ResizeObserver(updateCanvasResolution);
    observer.observe(container);
    window.addEventListener('resize', updateCanvasResolution);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateCanvasResolution);
    };
  }, []);

  // Main 60 FPS simulation + canvas render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSyncTime = 0;
    let lastCountsKey = '';
    let lastPhase = simRef.current.phase;

    const renderFrame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const state = simRef.current;
      const finishedThisFrame = stepSimulation(
        state,
        dt,
        speedRef.current,
        (predator) => onEliminationRef.current(predator),
      );

      // Push React HUD updates only when counts/phase change or every 100ms for clock
      const countsKey = `${state.counts.rock}-${state.counts.paper}-${state.counts.scissors}-${state.lowestPlayerCount}`;
      if (finishedThisFrame) {
        const snapshot: HudSnapshot = {
          phase: state.phase,
          counts: { ...state.counts },
          elapsedSeconds: state.elapsedSeconds,
          lowestPlayerCount: state.lowestPlayerCount,
          stats: buildMatchStats(state),
        };
        lastCountsKey = countsKey;
        lastPhase = state.phase;
        lastHudSyncTime = now;
        onMatchFinishRef.current(snapshot);
      } else if (
        countsKey !== lastCountsKey ||
        state.phase !== lastPhase ||
        (state.phase === 'running' && now - lastHudSyncTime >= 100)
      ) {
        lastCountsKey = countsKey;
        lastPhase = state.phase;
        lastHudSyncTime = now;
        onHudUpdateRef.current({
          phase: state.phase,
          counts: { ...state.counts },
          elapsedSeconds: state.elapsedSeconds,
          lowestPlayerCount: state.lowestPlayerCount,
          stats:
            state.phase === 'finished' ? buildMatchStats(state) : null,
        });
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const sprites = spritesRef.current;
      if (canvas && ctx && sprites) {
        const { width: cssW, height: cssH, dpr } = sizeRef.current;
        const scaleX = cssW / ARENA_WIDTH;
        const scaleY = cssH / ARENA_HEIGHT;

        ctx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY, 0, 0);

        // 1. Arena backdrop
        const bgGrad = ctx.createRadialGradient(
          ARENA_WIDTH * 0.5,
          ARENA_HEIGHT * 0.5,
          40,
          ARENA_WIDTH * 0.5,
          ARENA_HEIGHT * 0.5,
          ARENA_WIDTH * 0.72,
        );
        bgGrad.addColorStop(0, '#0c1324');
        bgGrad.addColorStop(1, '#060913');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

        // 2. Subtle tactical grid lines
        const gridStep = 48;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = gridStep; gx < ARENA_WIDTH; gx += gridStep) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, ARENA_HEIGHT);
        }
        for (let gy = gridStep; gy < ARENA_HEIGHT; gy += gridStep) {
          ctx.moveTo(0, gy);
          ctx.lineTo(ARENA_WIDTH, gy);
        }
        ctx.stroke();

        // Intersection dots
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        for (let gx = gridStep; gx < ARENA_WIDTH; gx += gridStep) {
          for (let gy = gridStep; gy < ARENA_HEIGHT; gy += gridStep) {
            ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
          }
        }

        // Center arena ring watermark
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.5, 86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.5, 6, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Shockwave hit rings
        for (let i = 0; i < state.shockwaves.length; i++) {
          const sw = state.shockwaves[i];
          const alpha = Math.max(0, sw.life / sw.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha * 0.75;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 2.4 * alpha + 0.6;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Entities (draw non-chosen factions first, chosen faction on top for visual clarity)
        const timeSec = now * 0.001;
        const playerTheme = state.playerFaction
          ? FACTION_CONFIG[state.playerFaction]
          : null;

        for (let pass = 0; pass < 2; pass++) {
          const drawChosenPass = pass === 1;
          for (let i = 0; i < state.entities.length; i++) {
            const e = state.entities[i];
            const isPlayerPick = e.faction === state.playerFaction;
            if (isPlayerPick !== drawChosenPass) continue;

            // Player faction tracking halo
            if (isPlayerPick && playerTheme) {
              const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4 + e.pulseOffset);
              ctx.save();
              ctx.strokeStyle = playerTheme.lightColor;
              ctx.globalAlpha = 0.25 + pulse * 0.3;
              ctx.lineWidth = 1.4;
              ctx.setLineDash([4, 3]);
              ctx.lineDashOffset = -timeSec * 14;
              ctx.beginPath();
              ctx.arc(e.x, e.y, e.radius + 4.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Capture / conversion flash ring
            if (e.flashTimer > 0) {
              const ft = Math.min(1, e.flashTimer / 0.36);
              ctx.save();
              ctx.strokeStyle =
                e.convertCooldown > 0
                  ? FACTION_CONFIG[e.faction].lightColor
                  : '#ffffff';
              ctx.globalAlpha = ft * 0.9;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(
                e.x,
                e.y,
                e.radius + 3 + (1 - ft) * 11,
                0,
                Math.PI * 2,
              );
              ctx.stroke();
              ctx.restore();
            }

            // Pre-rendered Lucide badge sprite
            const sprite = sprites[e.faction];
            const breath =
              state.phase === 'selecting'
                ? 1 + Math.sin(timeSec * 2.4 + e.pulseOffset) * 0.035
                : 1;
            const drawSize = BADGE_DRAW_SIZE * breath;
            ctx.drawImage(
              sprite,
              e.x - drawSize * 0.5,
              e.y - drawSize * 0.5,
              drawSize,
              drawSize,
            );
          }
        }

        // 5. Additive neon spark particles
        if (state.particles.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < state.particles.length; i++) {
            const p = state.particles[i];
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * (0.5 + alpha * 0.6), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [simRef]);

  const activeTheme = playerFaction ? FACTION_CONFIG[playerFaction] : null;
  const borderAccent = activeTheme
    ? activeTheme.borderClass
    : 'border-slate-700/60';
  const glowAccent = activeTheme
    ? activeTheme.glowShadowClass
    : 'shadow-[0_0_40px_-14px_rgba(56,189,248,0.28)]';

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[16/9] rounded-2xl overflow-hidden border bg-[#060913] transition-shadow duration-500 ${borderAccent} ${glowAccent}`}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        aria-label="RPS Arena Simulation Canvas"
      />

      {/* Subtle corner status overlay — keeps all 45 entities unobstructed */}
      {phase === 'selecting' && (
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-950/75 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <span>
            {playerFaction
              ? `${FACTION_CONFIG[playerFaction].name} selected — ready to deploy`
              : '3 squads staged — choose your champion below'}
          </span>
        </div>
      )}

      {phase === 'running' && playerFaction && simRef.current.counts[playerFaction] === 0 && (
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-rose-500/40 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-rose-200 backdrop-blur-md">
          <Eye className="h-3.5 w-3.5 text-rose-400" />
          <span>
            {FACTION_CONFIG[playerFaction].name} converted out — resolving final faction
          </span>
        </div>
      )}
    </div>
  );
}
