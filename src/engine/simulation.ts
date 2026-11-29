import {
  CLUTCH_THRESHOLD,
  FACTION_CONFIG,
  FACTIONS,
  TOTAL_UNITS,
  UNITS_PER_FACTION,
} from '../constants/factions';
import type {
  Entity,
  Faction,
  FactionCounts,
  MatchStats,
  Particle,
  ShockwaveRing,
  SimulationState,
} from '../types/game';

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 540;
export const ENTITY_RADIUS = 15;

// Triangle squad formation anchors: Top-Left, Top-Right, Center-Bottom
const CLUSTER_ANCHORS = [
  { x: 185, y: 140 },
  { x: 775, y: 140 },
  { x: 480, y: 410 },
] as const;

const FEAR_RADIUS = 148;
const SEPARATION_RADIUS = 42;
const WALL_MARGIN = 52;

const SEEK_WEIGHT = 1.45;
const EVADE_WEIGHT = 1.62;
const SEPARATION_WEIGHT = 1.02;
const WALL_WEIGHT = 2.2;
const WANDER_WEIGHT = 0.28;

const BASE_MAX_SPEED = 138;
const BASE_TURN_RATE = 7.4;
const CONVERT_COOLDOWN_SECONDS = 0.36;

function createZeroCounts(): FactionCounts {
  return { rock: 0, paper: 0, scissors: 0 };
}

function createInitialCounts(): FactionCounts {
  return {
    rock: UNITS_PER_FACTION,
    paper: UNITS_PER_FACTION,
    scissors: UNITS_PER_FACTION,
  };
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function clampToArena(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function spawnEntities(): Entity[] {
  // Shuffle which faction spawns in Top-Left, Top-Right, and Center-Bottom each match
  const randomizedFactions = shuffleInPlace([...FACTIONS]);
  const entities: Entity[] = [];
  const centerX = ARENA_WIDTH * 0.5;
  const centerY = ARENA_HEIGHT * 0.5;
  const safePad = ENTITY_RADIUS + 18;
  const goldenAngle = 2.399963229728653;

  let nextId = 0;

  for (let zoneIdx = 0; zoneIdx < CLUSTER_ANCHORS.length; zoneIdx++) {
    const faction = randomizedFactions[zoneIdx];
    const baseAnchor = CLUSTER_ANCHORS[zoneIdx];

    // Slight randomized shift per match so formations vary naturally while keeping zone identity
    const anchorX = baseAnchor.x + (Math.random() - 0.5) * 64;
    const anchorY = baseAnchor.y + (Math.random() - 0.5) * 36;
    const squadRotation = Math.random() * Math.PI * 2;

    const squadPositions: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < UNITS_PER_FACTION; i++) {
      // Compact organic sunflower pack so the 15 squad members stick tightly together
      const radius = 21.5 * Math.sqrt(i + 0.35);
      const theta =
        squadRotation + i * goldenAngle + (Math.random() - 0.5) * 0.22;
      const jitterR = radius + (Math.random() - 0.5) * 5;

      const x = clampToArena(
        anchorX + Math.cos(theta) * jitterR,
        safePad,
        ARENA_WIDTH - safePad,
      );
      const y = clampToArena(
        anchorY + Math.sin(theta) * jitterR,
        safePad,
        ARENA_HEIGHT - safePad,
      );
      squadPositions.push({ x, y });
    }

    // Local relaxation pass so squad badges stick together cleanly without overlapping
    const minClusterGap = ENTITY_RADIUS * 2.25;
    for (let iter = 0; iter < 16; iter++) {
      for (let a = 0; a < squadPositions.length; a++) {
        for (let b = a + 1; b < squadPositions.length; b++) {
          const pa = squadPositions[a];
          const pb = squadPositions[b];
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < minClusterGap) {
            const push = (minClusterGap - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            pa.x = clampToArena(pa.x - nx * push, safePad, ARENA_WIDTH - safePad);
            pa.y = clampToArena(pa.y - ny * push, safePad, ARENA_HEIGHT - safePad);
            pb.x = clampToArena(pb.x + nx * push, safePad, ARENA_WIDTH - safePad);
            pb.y = clampToArena(pb.y + ny * push, safePad, ARENA_HEIGHT - safePad);
          }
        }
      }
    }

    // Aim initial momentum gently inward toward the arena center
    const toCenterAngle = Math.atan2(centerY - anchorY, centerX - anchorX);
    for (let i = 0; i < squadPositions.length; i++) {
      const pos = squadPositions[i];
      const heading = toCenterAngle + (Math.random() - 0.5) * 0.7;
      const initialSpeed = 72 + Math.random() * 22;

      entities.push({
        id: nextId++,
        faction,
        x: pos.x,
        y: pos.y,
        vx: Math.cos(heading) * initialSpeed,
        vy: Math.sin(heading) * initialSpeed,
        radius: ENTITY_RADIUS,
        angle: heading,
        pulseOffset: Math.random() * Math.PI * 2,
        flashTimer: 0,
        convertCooldown: 0,
        captures: 0,
      });
    }
  }

  return shuffleInPlace(entities);
}

export function createSimulation(
  playerFaction: Faction | null = null,
): SimulationState {
  return {
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    phase: 'selecting',
    playerFaction,
    entities: spawnEntities(),
    particles: [],
    shockwaves: [],
    counts: createInitialCounts(),
    lowestCounts: createInitialCounts(),
    peakCounts: createInitialCounts(),
    captures: createZeroCounts(),
    lowestPlayerCount: UNITS_PER_FACTION,
    peakDeficit: 0,
    totalConversions: 0,
    elapsedSeconds: 0,
    twoFactionTimer: 0,
    winningFaction: null,
  };
}

function spawnConversionEffects(
  state: SimulationState,
  x: number,
  y: number,
  newFaction: Faction,
  oldFaction: Faction,
): void {
  const newTheme = FACTION_CONFIG[newFaction];
  const oldTheme = FACTION_CONFIG[oldFaction];

  const particleCount = 18;
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 65 + Math.random() * 195;
    const maxLife = 0.32 + Math.random() * 0.3;
    const roll = Math.random();
    const color =
      roll < 0.6
        ? newTheme.color
        : roll < 0.85
          ? newTheme.lightColor
          : oldTheme.lightColor;

    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.8 + Math.random() * 2.6,
      color,
      life: maxLife,
      maxLife,
    });
  }

  state.shockwaves.push({
    x,
    y,
    radius: ENTITY_RADIUS * 0.7,
    maxRadius: ENTITY_RADIUS * 3.1,
    color: newTheme.color,
    life: 0.34,
    maxLife: 0.34,
  });
}

function updateEffects(state: SimulationState, dt: number): void {
  const nextParticles: Particle[] = [];
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vx *= Math.pow(0.08, dt);
    p.vy *= Math.pow(0.08, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    nextParticles.push(p);
  }
  state.particles = nextParticles;

  const nextShockwaves: ShockwaveRing[] = [];
  for (let i = 0; i < state.shockwaves.length; i++) {
    const s = state.shockwaves[i];
    s.life -= dt;
    if (s.life <= 0) continue;
    const progress = 1 - s.life / s.maxLife;
    s.radius =
      ENTITY_RADIUS * 0.7 +
      (s.maxRadius - ENTITY_RADIUS * 0.7) * (1 - Math.pow(1 - progress, 2));
    nextShockwaves.push(s);
  }
  state.shockwaves = nextShockwaves;
}

function stepPhysicsSubstep(
  state: SimulationState,
  dt: number,
  onCapture?: (captor: Faction) => void,
): boolean {
  const { entities, width, height, counts } = state;
  const activeFactions = FACTIONS.filter((f) => counts[f] > 0);
  const isTwoFactionEndgame = activeFactions.length === 2;

  if (isTwoFactionEndgame) {
    state.twoFactionTimer += dt;
  }

  const centerX = width * 0.5;
  const centerY = height * 0.5;

  // 1. Steering acceleration & movement for all 45 units
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];

    if (e.flashTimer > 0) {
      e.flashTimer = Math.max(0, e.flashTimer - dt);
    }
    if (e.convertCooldown > 0) {
      e.convertCooldown = Math.max(0, e.convertCooldown - dt);
    }

    const config = FACTION_CONFIG[e.faction];
    const preyFaction = config.prey;
    const predFaction = config.predator;

    let nearestPrey: Entity | null = null;
    let nearestPreyDistSq = Infinity;

    let evadeX = 0;
    let evadeY = 0;
    let predatorCountNear = 0;

    let sepX = 0;
    let sepY = 0;

    for (let j = 0; j < entities.length; j++) {
      if (i === j) continue;
      const other = entities[j];

      const dx = other.x - e.x;
      const dy = other.y - e.y;
      const distSq = dx * dx + dy * dy;

      if (other.faction === preyFaction) {
        if (distSq < nearestPreyDistSq) {
          nearestPreyDistSq = distSq;
          nearestPrey = other;
        }
      } else if (other.faction === predFaction) {
        if (distSq < FEAR_RADIUS * FEAR_RADIUS) {
          const dist = Math.sqrt(distSq) || 0.001;
          const urgency = 1 - dist / FEAR_RADIUS;
          const strength = urgency * urgency;
          evadeX -= (dx / dist) * strength;
          evadeY -= (dy / dist) * strength;
          predatorCountNear++;
        }
      } else {
        if (distSq < SEPARATION_RADIUS * SEPARATION_RADIUS) {
          const dist = Math.sqrt(distSq) || 0.001;
          const strength = (SEPARATION_RADIUS - dist) / SEPARATION_RADIUS;
          sepX -= (dx / dist) * strength;
          sepY -= (dy / dist) * strength;
        }
      }
    }

    let steerX = 0;
    let steerY = 0;

    const isApexPredatorInEndgame =
      isTwoFactionEndgame && counts[predFaction] === 0;
    const isLonePreyInEndgame =
      isTwoFactionEndgame && counts[preyFaction] === 0;
    const battleFrenzy = Math.min(
      1.0,
      Math.max(0, (state.elapsedSeconds - 18) / 14),
    );

    // Seek nearest prey (predictive intercept at mid/long range, direct lock at close range)
    if (nearestPrey) {
      const dist = Math.sqrt(nearestPreyDistSq) || 0.001;
      const leadTime = dist > 72 ? Math.min(0.28, (dist - 72) / 320) : 0;
      const targetX = clampToArena(
        nearestPrey.x + nearestPrey.vx * leadTime,
        ENTITY_RADIUS,
        width - ENTITY_RADIUS,
      );
      const targetY = clampToArena(
        nearestPrey.y + nearestPrey.vy * leadTime,
        ENTITY_RADIUS,
        height - ENTITY_RADIUS,
      );
      const dxT = targetX - e.x;
      const dyT = targetY - e.y;
      const distT = Math.hypot(dxT, dyT) || 0.001;
      const baseBoost = isApexPredatorInEndgame
        ? 1.75
        : predatorCountNear === 0
          ? 1.25
          : 1.05;
      const seekBoost = baseBoost * (1 + battleFrenzy * 1.15);
      steerX += (dxT / distT) * SEEK_WEIGHT * seekBoost;
      steerY += (dyT / distT) * SEEK_WEIGHT * seekBoost;
    }

    // Evade nearby predators
    if (predatorCountNear > 0 && battleFrenzy < 1) {
      const evadeMag = Math.hypot(evadeX, evadeY) || 1;
      const cappedFactor = Math.min(1.4, evadeMag);
      const evadeScale = Math.max(0, 1 - battleFrenzy);
      steerX += (evadeX / evadeMag) * EVADE_WEIGHT * cappedFactor * evadeScale;
      steerY += (evadeY / evadeMag) * EVADE_WEIGHT * cappedFactor * evadeScale;
    }

    // Same-faction separation
    const sepMag = Math.hypot(sepX, sepY);
    if (sepMag > 0.001) {
      steerX += (sepX / sepMag) * SEPARATION_WEIGHT * Math.min(1.2, sepMag);
      steerY += (sepY / sepMag) * SEPARATION_WEIGHT * Math.min(1.2, sepMag);
    }

    // Soft boundary repulsion
    if (e.x < WALL_MARGIN) {
      const t = (WALL_MARGIN - e.x) / WALL_MARGIN;
      steerX += WALL_WEIGHT * Math.pow(t, 1.4);
    } else if (e.x > width - WALL_MARGIN) {
      const t = (e.x - (width - WALL_MARGIN)) / WALL_MARGIN;
      steerX -= WALL_WEIGHT * Math.pow(t, 1.4);
    }

    if (e.y < WALL_MARGIN) {
      const t = (WALL_MARGIN - e.y) / WALL_MARGIN;
      steerY += WALL_WEIGHT * Math.pow(t, 1.4);
    } else if (e.y > height - WALL_MARGIN) {
      const t = (e.y - (height - WALL_MARGIN)) / WALL_MARGIN;
      steerY -= WALL_WEIGHT * Math.pow(t, 1.4);
    }

    // Corner trap escape
    const nearHorizEdge =
      e.x < WALL_MARGIN * 1.4 || e.x > width - WALL_MARGIN * 1.4;
    const nearVertEdge =
      e.y < WALL_MARGIN * 1.4 || e.y > height - WALL_MARGIN * 1.4;
    if (nearHorizEdge && nearVertEdge) {
      const toCenterX = centerX - e.x;
      const toCenterY = centerY - e.y;
      const toCenterDist = Math.hypot(toCenterX, toCenterY) || 1;
      steerX += (toCenterX / toCenterDist) * 0.9;
      steerY += (toCenterY / toCenterDist) * 0.9;
    }

    // Draw perimeter units gently inward during 2-faction endgame or late battle frenzy
    if (isLonePreyInEndgame || battleFrenzy > 0.05) {
      const dxC = centerX - e.x;
      const dyC = centerY - e.y;
      const distC = Math.hypot(dxC, dyC) || 1;
      if (distC > Math.min(width, height) * 0.25) {
        const pull = isLonePreyInEndgame ? 0.65 : battleFrenzy * 0.75;
        steerX += (dxC / distC) * pull;
        steerY += (dyC / distC) * pull;
      }
    }

    // Smooth organic wander perpendicular to heading
    const speedNow = Math.hypot(e.vx, e.vy) || 1;
    const perpX = -e.vy / speedNow;
    const perpY = e.vx / speedNow;
    const wander =
      Math.sin(state.elapsedSeconds * 2.5 + e.pulseOffset) *
      WANDER_WEIGHT *
      (1 - battleFrenzy * 0.85);
    steerX += perpX * wander;
    steerY += perpY * wander;

    // Target speed envelope
    const freqByFaction =
      e.faction === 'rock' ? 1.7 : e.faction === 'paper' ? 2.3 : 2.9;
    const unitTempo =
      1 + 0.05 * Math.sin(state.elapsedSeconds * freqByFaction + e.pulseOffset);
    let targetSpeed = BASE_MAX_SPEED * unitTempo;
    if (isApexPredatorInEndgame) {
      const ramp = Math.min(0.46, 0.2 + state.twoFactionTimer * 0.045);
      targetSpeed *= 1 + ramp;
    } else if (nearestPrey && nearestPreyDistSq < 150 * 150) {
      targetSpeed *= 1.12 + battleFrenzy * 0.16;
    }

    // Reynolds velocity steering
    const steerMag = Math.hypot(steerX, steerY);
    const desiredVx =
      steerMag > 0.001 ? (steerX / steerMag) * targetSpeed : e.vx;
    const desiredVy =
      steerMag > 0.001 ? (steerY / steerMag) * targetSpeed : e.vy;

    const turnRate = BASE_TURN_RATE + battleFrenzy * 6.5;
    const blend = 1 - Math.exp(-turnRate * dt);
    e.vx += (desiredVx - e.vx) * blend;
    e.vy += (desiredVy - e.vy) * blend;

    e.x += e.vx * dt;
    e.y += e.vy * dt;

    // Hard safety boundary clamp with gentle bounce
    const pad = e.radius + 6;
    if (e.x < pad) {
      e.x = pad;
      if (e.vx < 0) e.vx *= -0.6;
    } else if (e.x > width - pad) {
      e.x = width - pad;
      if (e.vx > 0) e.vx *= -0.6;
    }
    if (e.y < pad) {
      e.y = pad;
      if (e.vy < 0) e.vy *= -0.6;
    } else if (e.y > height - pad) {
      e.y = height - pad;
      if (e.vy > 0) e.vy *= -0.6;
    }

    e.angle = Math.atan2(e.vy, e.vx);
  }

  // 2. Soft positional push-apart for same-faction collisions so icons never stack
  for (let i = 0; i < entities.length; i++) {
    const a = entities[i];
    for (let j = i + 1; j < entities.length; j++) {
      const b = entities[j];
      if (a.faction !== b.faction) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius + 1;
      const distSq = dx * dx + dy * dy;
      if (distSq > 0.0001 && distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const overlap = (minDist - dist) * 0.38;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
      }
    }
  }

  // 3. Predator-prey capture & conversion (prey joins predator's faction!)
  const hitDist = ENTITY_RADIUS * 2 - 2;
  const hitDistSq = hitDist * hitDist;

  for (let i = 0; i < entities.length; i++) {
    const predator = entities[i];
    if (predator.convertCooldown > 0) continue;
    const targetFaction = FACTION_CONFIG[predator.faction].prey;

    for (let j = 0; j < entities.length; j++) {
      if (i === j) continue;
      const prey = entities[j];
      if (prey.faction !== targetFaction || prey.convertCooldown > 0) continue;

      const dx = prey.x - predator.x;
      const dy = prey.y - predator.y;
      if (dx * dx + dy * dy <= hitDistSq) {
        const previousFaction = prey.faction;
        prey.faction = predator.faction;
        prey.convertCooldown = CONVERT_COOLDOWN_SECONDS;
        prey.flashTimer = 0.36;
        predator.flashTimer = 0.22;
        predator.captures += 1;

        state.counts[previousFaction] = Math.max(
          0,
          state.counts[previousFaction] - 1,
        );
        state.counts[predator.faction] += 1;
        state.captures[predator.faction] += 1;
        state.totalConversions += 1;

        // Slight separation & momentum alignment so the newly converted ally joins cleanly
        const dist = Math.hypot(dx, dy) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;
        prey.x = clampToArena(
          prey.x + nx * 6,
          prey.radius + 6,
          width - prey.radius - 6,
        );
        prey.y = clampToArena(
          prey.y + ny * 6,
          prey.radius + 6,
          height - prey.radius - 6,
        );
        prey.vx = (prey.vx + predator.vx) * 0.5;
        prey.vy = (prey.vy + predator.vy) * 0.5;

        spawnConversionEffects(
          state,
          (predator.x + prey.x) * 0.5,
          (predator.y + prey.y) * 0.5,
          predator.faction,
          previousFaction,
        );
        onCapture?.(predator.faction);

        // Refresh extreme tracking immediately after each conversion
        for (const f of FACTIONS) {
          const c = state.counts[f];
          if (c > 0 && c < state.lowestCounts[f]) {
            state.lowestCounts[f] = c;
          }
          if (c > state.peakCounts[f]) {
            state.peakCounts[f] = c;
          }
        }

        if (state.playerFaction) {
          const pc = state.counts[state.playerFaction];
          if (pc > 0 && pc < state.lowestPlayerCount) {
            state.lowestPlayerCount = pc;
          }
          const maxOpponent = Math.max(
            ...FACTIONS.filter((f) => f !== state.playerFaction).map(
              (f) => state.counts[f],
            ),
          );
          if (pc > 0) {
            state.peakDeficit = Math.max(state.peakDeficit, maxOpponent - pc);
          }
        }

        const survivors = FACTIONS.filter((f) => state.counts[f] > 0);
        if (survivors.length <= 1) {
          state.winningFaction = survivors[0] ?? predator.faction;
          state.phase = 'finished';
          return true;
        }
      }
    }
  }

  return false;
}

export function stepSimulation(
  state: SimulationState,
  frameDtSeconds: number,
  speedMultiplier: 1 | 2,
  onCapture?: (captor: Faction) => void,
): boolean {
  const clampedDt = Math.min(0.04, Math.max(0, frameDtSeconds));
  if (clampedDt === 0) return false;

  updateEffects(state, clampedDt * speedMultiplier);

  if (state.phase !== 'running') {
    return false;
  }

  const substeps = speedMultiplier === 2 ? 2 : 1;
  for (let s = 0; s < substeps; s++) {
    state.elapsedSeconds += clampedDt;
    if (stepPhysicsSubstep(state, clampedDt, onCapture)) {
      return true;
    }
  }

  return false;
}

export function buildMatchStats(state: SimulationState): MatchStats {
  const winner = state.winningFaction;
  const player = state.playerFaction;
  const playerWon = Boolean(winner && player && winner === player);
  const isClutchWin =
    playerWon &&
    state.lowestPlayerCount >= 1 &&
    state.lowestPlayerCount <= CLUTCH_THRESHOLD;

  return {
    winningFaction: winner,
    playerFaction: player,
    playerWon,
    isClutchWin,
    durationSeconds: state.elapsedSeconds,
    lowestCounts: { ...state.lowestCounts },
    peakCounts: { ...state.peakCounts },
    captures: { ...state.captures },
    lowestPlayerCount:
      player && state.counts[player] === 0 ? 0 : state.lowestPlayerCount,
    peakDeficit: state.peakDeficit,
    winnerCount: winner ? state.counts[winner] : TOTAL_UNITS,
    totalConversions: state.totalConversions,
  };
}
