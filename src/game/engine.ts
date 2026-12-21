import { ATTRACT_STAGE, BRICK_MATERIALS, buildBricksForStage, POWERUP_SPECS, STAGES } from './levels';
import {
  ARENA_PADDING_X,
  ARENA_TOP,
  Ball,
  BALL_RADIUS,
  BASE_BALL_SPEED,
  BodyDatasetState,
  Brick,
  DifficultyId,
  FloatingPopup,
  GameAudioEvent,
  GameWorld,
  HudSnapshot,
  INITIAL_LIVES,
  InputState,
  MAX_LIVES,
  MAX_PARTICLES,
  MAX_POPUPS,
  MAX_SHOCKWAVES,
  PADDLE_HEIGHT,
  PADDLE_Y,
  Particle,
  PowerUpType,
  Shockwave,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './types';

const POWERUP_KEYS: PowerUpType[] = ['expand', 'multi', 'pierce', 'slow', 'shield', 'life'];
const TRAIL_LENGTH = 10;

function createParticlePool(): Particle[] {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    rotation: 0,
    vRot: 0,
    life: 0,
    maxLife: 0.4,
    color: '#F5F0E6',
    shape: 'shard' as const,
  }));
}

function createShockwavePool(): Shockwave[] {
  return Array.from({ length: MAX_SHOCKWAVES }, () => ({
    active: false,
    x: 0,
    y: 0,
    radius: 0,
    maxRadius: 90,
    life: 0,
    maxLife: 0.35,
    color: '#E8A838',
  }));
}

function createPopupPool(): FloatingPopup[] {
  return Array.from({ length: MAX_POPUPS }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -40,
    text: '',
    subtext: '',
    color: '#F5F0E6',
    life: 0,
    maxLife: 0.75,
    scale: 1,
  }));
}

export function nextRandom(world: GameWorld): number {
  let t = (world.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getBasePaddleWidth(difficulty: DifficultyId): number {
  return difficulty === 'challenge' ? 112 : 132;
}

export function getStageBallSpeed(stageIndex: number, difficulty: DifficultyId, slowActive: boolean): number {
  const stage = STAGES[Math.min(stageIndex, STAGES.length - 1)] ?? STAGES[0];
  const diffMult = difficulty === 'challenge' ? 1.15 : 1.0;
  const slowMult = slowActive ? 0.75 : 1.0;
  return BASE_BALL_SPEED * stage.speedMultiplier * diffMult * slowMult;
}

export function computeComboMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  return Math.min(4, 1 + Math.floor((combo - 1) / 3) * 0.5);
}

export function computeBrickPoints(baseScore: number, combo: number): number {
  return Math.round(baseScore * computeComboMultiplier(combo));
}

function createDockedBall(world: GameWorld, offset = 0): Ball {
  const speed = getStageBallSpeed(world.stageIndex, world.difficulty, world.timers.slow > 0);
  const bx = world.paddle.x + world.paddle.width * 0.5 + offset;
  const by = world.paddle.y - BALL_RADIUS - 1;
  return {
    id: world.nextEntityId++,
    x: bx,
    y: by,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    speed,
    stuckToPaddle: true,
    stuckOffset: offset,
    pierceActive: world.timers.pierce > 0,
    trail: Array.from({ length: TRAIL_LENGTH }, () => ({ x: bx, y: by })),
    trailCount: 0,
  };
}

export function createInitialWorld(bestScore = 0, difficulty: DifficultyId = 'standard', seed = 20261220): GameWorld {
  const baseWidth = getBasePaddleWidth(difficulty);
  const { bricks, nextId } = buildBricksForStage(ATTRACT_STAGE, 1);

  const world: GameWorld = {
    mode: 'title',
    difficulty,
    stageIndex: 0,
    score: 0,
    bestScore,
    lives: INITIAL_LIVES,
    maxLives: MAX_LIVES,
    combo: 0,
    maxCombo: 0,
    bricksBroken: 0,
    elapsedSeconds: 0,
    aimAngle: -Math.PI / 2 + 0.22,
    aimDir: 1,
    hitstop: 0,
    shakeTrauma: 0,
    defeatDelay: 0,
    stageClearTimer: 0,
    shieldActive: false,
    shieldFlash: 0,
    timers: {
      expand: 0,
      pierce: 0,
      slow: 0,
    },
    paddle: {
      x: (WORLD_WIDTH - baseWidth) * 0.5,
      y: PADDLE_Y,
      width: baseWidth,
      targetWidth: baseWidth,
      baseWidth,
      height: PADDLE_HEIGHT,
      vx: 0,
      hitRecoil: 0,
    },
    balls: [],
    bricks,
    powerUps: [],
    particles: createParticlePool(),
    particleCursor: 0,
    shockwaves: createShockwavePool(),
    shockwaveCursor: 0,
    popups: createPopupPool(),
    popupCursor: 0,
    nextEntityId: nextId,
    rngState: seed,
    summary: null,
  };

  // Launch an attract-mode demo ball immediately
  const demoBall = createDockedBall(world, 0);
  demoBall.stuckToPaddle = false;
  demoBall.speed = BASE_BALL_SPEED * 0.96;
  const angle = -Math.PI / 2 + 0.42;
  demoBall.vx = Math.cos(angle) * demoBall.speed;
  demoBall.vy = Math.sin(angle) * demoBall.speed;
  world.balls.push(demoBall);

  return world;
}

export function resetToTitleAttract(world: GameWorld): void {
  const fresh = createInitialWorld(world.bestScore, world.difficulty, (world.rngState ^ 0x9e3779b9) >>> 0);
  Object.assign(world, fresh);
}

export function loadStage(world: GameWorld, stageIndex: number): void {
  const stage = STAGES[Math.min(stageIndex, STAGES.length - 1)] ?? STAGES[0];
  const { bricks, nextId } = buildBricksForStage(stage, world.nextEntityId);
  world.stageIndex = stageIndex;
  world.bricks = bricks;
  world.nextEntityId = nextId;
  world.powerUps = [];
  world.timers.expand = 0;
  world.timers.pierce = 0;
  world.timers.slow = 0;
  world.combo = 0;
  world.stageClearTimer = 0;
  world.hitstop = 0;
  world.aimAngle = -Math.PI / 2 + 0.24;
  world.aimDir = 1;

  const baseWidth = getBasePaddleWidth(world.difficulty);
  world.paddle.baseWidth = baseWidth;
  world.paddle.targetWidth = baseWidth;
  world.paddle.width = baseWidth;
  world.paddle.x = (WORLD_WIDTH - baseWidth) * 0.5;
  world.paddle.vx = 0;
  world.paddle.hitRecoil = 0;

  world.balls = [createDockedBall(world, 0)];
}

export function startNewGame(world: GameWorld, difficulty?: DifficultyId): void {
  if (difficulty) {
    world.difficulty = difficulty;
  }
  world.mode = 'playing';
  world.score = 0;
  world.lives = INITIAL_LIVES;
  world.combo = 0;
  world.maxCombo = 0;
  world.bricksBroken = 0;
  world.elapsedSeconds = 0;
  world.shieldActive = false;
  world.shieldFlash = 0;
  world.defeatDelay = 0;
  world.shakeTrauma = 0;
  world.summary = null;
  clearEffects(world);
  loadStage(world, 0);
}

function clearEffects(world: GameWorld): void {
  for (let i = 0; i < world.particles.length; i++) {
    world.particles[i].active = false;
  }
  for (let i = 0; i < world.shockwaves.length; i++) {
    world.shockwaves[i].active = false;
  }
  for (let i = 0; i < world.popups.length; i++) {
    world.popups[i].active = false;
  }
}

export function spawnParticles(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  shape: 'shard' | 'spark' = 'shard'
): void {
  for (let i = 0; i < count; i++) {
    const p = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;

    const angle = nextRandom(world) * Math.PI * 2;
    const speed = speedMin + nextRandom(world) * (speedMax - speedMin);
    p.active = true;
    p.x = x + (nextRandom(world) - 0.5) * 14;
    p.y = y + (nextRandom(world) - 0.5) * 10;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - 35;
    p.size = shape === 'shard' ? 3.5 + nextRandom(world) * 4.5 : 2 + nextRandom(world) * 2.5;
    p.rotation = nextRandom(world) * Math.PI * 2;
    p.vRot = (nextRandom(world) - 0.5) * 14;
    p.maxLife = 0.28 + nextRandom(world) * 0.34;
    p.life = p.maxLife;
    p.color = color;
    p.shape = shape;
  }
}

export function spawnShockwave(world: GameWorld, x: number, y: number, maxRadius: number, color: string): void {
  const sw = world.shockwaves[world.shockwaveCursor];
  world.shockwaveCursor = (world.shockwaveCursor + 1) % MAX_SHOCKWAVES;
  sw.active = true;
  sw.x = x;
  sw.y = y;
  sw.radius = 12;
  sw.maxRadius = maxRadius;
  sw.maxLife = 0.34;
  sw.life = sw.maxLife;
  sw.color = color;
}

export function spawnPopup(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  subtext = '',
  scale = 1
): void {
  const pop = world.popups[world.popupCursor];
  world.popupCursor = (world.popupCursor + 1) % MAX_POPUPS;
  pop.active = true;
  pop.x = Math.max(ARENA_PADDING_X + 48, Math.min(WORLD_WIDTH - ARENA_PADDING_X - 48, x));
  pop.y = y;
  pop.vy = -52;
  pop.text = text;
  pop.subtext = subtext;
  pop.color = color;
  pop.maxLife = 0.78;
  pop.life = pop.maxLife;
  pop.scale = scale;
}

export function launchDockedBalls(world: GameWorld, events: GameAudioEvent[]): boolean {
  let launched = false;
  const speed = getStageBallSpeed(world.stageIndex, world.difficulty, world.timers.slow > 0);
  for (let i = 0; i < world.balls.length; i++) {
    const ball = world.balls[i];
    if (!ball.stuckToPaddle) continue;
    ball.stuckToPaddle = false;
    ball.speed = speed;
    ball.vx = Math.cos(world.aimAngle) * speed;
    ball.vy = Math.sin(world.aimAngle) * speed;
    launched = true;
  }
  if (launched) {
    world.paddle.hitRecoil = 5;
    events.push({ type: 'launch' });
  }
  return launched;
}

function choosePowerUpType(world: GameWorld): PowerUpType {
  let totalWeight = 0;
  for (let i = 0; i < POWERUP_KEYS.length; i++) {
    const key = POWERUP_KEYS[i];
    // Reduce life drop weight when already at max lives
    const w = key === 'life' && world.lives >= world.maxLives ? 0 : POWERUP_SPECS[key].weight;
    totalWeight += w;
  }
  let roll = nextRandom(world) * totalWeight;
  for (let i = 0; i < POWERUP_KEYS.length; i++) {
    const key = POWERUP_KEYS[i];
    const w = key === 'life' && world.lives >= world.maxLives ? 0 : POWERUP_SPECS[key].weight;
    roll -= w;
    if (roll <= 0) return key;
  }
  return 'expand';
}

export function applyPowerUp(world: GameWorld, type: PowerUpType, x: number, y: number, events: GameAudioEvent[]): void {
  const spec = POWERUP_SPECS[type];
  events.push({ type: 'powerup' });
  spawnParticles(world, x, y, 10, spec.accentColor, 80, 210, 'spark');

  switch (type) {
    case 'expand': {
      world.timers.expand = 14;
      world.paddle.targetWidth = Math.min(208, world.paddle.baseWidth * 1.48);
      spawnPopup(world, x, y - 16, '寬板強化', spec.accentColor);
      break;
    }
    case 'multi': {
      const source = world.balls.find((b) => !b.stuckToPaddle) ?? world.balls[0];
      if (source) {
        if (source.stuckToPaddle) {
          launchDockedBalls(world, events);
        }
        const baseAngle = Math.atan2(source.vy, source.vx);
        const speed = getStageBallSpeed(world.stageIndex, world.difficulty, world.timers.slow > 0);
        const offsets = [-0.28, 0.28];
        for (let i = 0; i < offsets.length; i++) {
          if (world.balls.length >= 6) break;
          const ang = baseAngle + offsets[i];
          const vy = Math.sin(ang) * speed;
          const adjustedVy = Math.abs(vy) < speed * 0.28 ? -speed * 0.45 : vy;
          const vx = Math.cos(ang) * speed;
          const mag = Math.hypot(vx, adjustedVy) || 1;
          world.balls.push({
            id: world.nextEntityId++,
            x: source.x,
            y: source.y,
            vx: (vx / mag) * speed,
            vy: (adjustedVy / mag) * speed,
            radius: BALL_RADIUS,
            speed,
            stuckToPaddle: false,
            stuckOffset: 0,
            pierceActive: world.timers.pierce > 0,
            trail: Array.from({ length: TRAIL_LENGTH }, () => ({ x: source.x, y: source.y })),
            trailCount: 0,
          });
        }
      }
      spawnPopup(world, x, y - 16, '三重分球', spec.accentColor);
      break;
    }
    case 'pierce': {
      world.timers.pierce = 8;
      for (let i = 0; i < world.balls.length; i++) {
        world.balls[i].pierceActive = true;
      }
      spawnPopup(world, x, y - 16, '貫穿火球', spec.accentColor);
      break;
    }
    case 'slow': {
      world.timers.slow = 10;
      const slowSpeed = getStageBallSpeed(world.stageIndex, world.difficulty, true);
      for (let i = 0; i < world.balls.length; i++) {
        const b = world.balls[i];
        b.speed = slowSpeed;
        if (!b.stuckToPaddle) {
          const mag = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / mag) * slowSpeed;
          b.vy = (b.vy / mag) * slowSpeed;
        }
      }
      spawnPopup(world, x, y - 16, '緩速控球', spec.accentColor);
      break;
    }
    case 'shield': {
      world.shieldActive = true;
      world.shieldFlash = 0.5;
      spawnPopup(world, x, y - 16, '底線護盾', spec.accentColor);
      break;
    }
    case 'life': {
      if (world.lives < world.maxLives) {
        world.lives += 1;
        spawnPopup(world, x, y - 16, '生命 +1', spec.accentColor);
      } else {
        world.score += 250;
        if (world.score > world.bestScore) world.bestScore = world.score;
        spawnPopup(world, x, y - 16, '+250 滿血獎勵', spec.accentColor);
      }
      break;
    }
  }
}

export function damageBrick(
  world: GameWorld,
  brick: Brick,
  damage: number,
  events: GameAudioEvent[],
  fromChain = false
): void {
  if (!brick.destructible || brick.hp <= 0) return;

  brick.hp -= damage;
  brick.hitFlash = 0.11;
  const cx = brick.x + brick.width * 0.5;
  const cy = brick.y + brick.height * 0.5;
  const mat = BRICK_MATERIALS[brick.kind];

  if (brick.hp > 0) {
    // Damaged armored brick
    world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.14);
    spawnParticles(world, cx, cy, 5, mat.topHighlight, 60, 160, 'spark');
    events.push({ type: 'armor', combo: world.combo });
    return;
  }

  // Brick destroyed
  brick.hp = 0;
  if (world.mode === 'playing') {
    world.combo += 1;
    if (world.combo > world.maxCombo) {
      world.maxCombo = world.combo;
    }
    world.bricksBroken += 1;
    const points = computeBrickPoints(brick.scoreValue, world.combo);
    world.score += points;
    if (world.score > world.bestScore) {
      world.bestScore = world.score;
    }

    const comboText = world.combo >= 3 ? `${world.combo} 連擊` : '';
    spawnPopup(
      world,
      cx,
      cy - 4,
      `+${points}`,
      world.combo >= 6 ? '#F4C96B' : '#F5F0E6',
      comboText,
      world.combo >= 6 ? 1.15 : 1
    );

    // Maybe spawn power-up
    if (!fromChain || brick.kind === 'blaze') {
      const chance = world.difficulty === 'challenge' ? brick.dropChance * 0.85 : brick.dropChance;
      if (nextRandom(world) < chance) {
        world.powerUps.push({
          id: world.nextEntityId++,
          type: choosePowerUpType(world),
          x: cx,
          y: cy,
          vy: 155,
          width: 44,
          height: 22,
          pulse: 0,
        });
      }
    }
  }

  const isHeavy = brick.kind === 'blaze' || brick.kind === 'steel';
  spawnParticles(world, cx, cy, isHeavy ? 18 : 10, mat.particleColor, 70, isHeavy ? 280 : 210, 'shard');
  world.shakeTrauma = Math.min(1, world.shakeTrauma + (brick.kind === 'blaze' ? 0.55 : isHeavy ? 0.28 : 0.12));

  if (brick.kind === 'blaze') {
    world.hitstop = Math.max(world.hitstop, 0.048);
    spawnShockwave(world, cx, cy, 118, '#F39C38');
    events.push({ type: 'blaze', combo: world.combo });

    // Chain explosion damages all adjacent bricks within 1 cell
    const neighbors = world.bricks.filter(
      (other) =>
        other.id !== brick.id &&
        other.destructible &&
        other.hp > 0 &&
        Math.abs(other.row - brick.row) <= 1 &&
        Math.abs(other.col - brick.col) <= 1
    );
    for (let i = 0; i < neighbors.length; i++) {
      damageBrick(world, neighbors[i], 2, events, true);
    }
  } else {
    if (isHeavy) {
      world.hitstop = Math.max(world.hitstop, 0.032);
    }
    events.push({ type: 'brick', combo: world.combo });
  }
}

export function resolveBallPaddleBounce(ball: Ball, paddle: GameWorld['paddle']): void {
  const paddleCenter = paddle.x + paddle.width * 0.5;
  const hitNorm = Math.max(-1, Math.min(1, (ball.x - paddleCenter) / (paddle.width * 0.5)));
  const maxBounceAngle = (62 * Math.PI) / 180;
  const bounceAngle = hitNorm * maxBounceAngle;

  const spinBias = Math.max(-0.18, Math.min(0.18, paddle.vx / 1800));
  const finalAngle = Math.max(-maxBounceAngle, Math.min(maxBounceAngle, bounceAngle + spinBias));

  ball.vx = Math.sin(finalAngle) * ball.speed;
  ball.vy = -Math.cos(finalAngle) * ball.speed;
  ball.y = paddle.y - ball.radius - 0.5;
}

function enforceMinVerticalVelocity(ball: Ball): void {
  const minVy = ball.speed * 0.24;
  if (Math.abs(ball.vy) < minVy) {
    const signY = ball.vy >= 0 ? 1 : -1;
    const signX = ball.vx >= 0 ? 1 : -1;
    ball.vy = signY * minVy;
    ball.vx = signX * Math.sqrt(Math.max(1, ball.speed * ball.speed - ball.vy * ball.vy));
  }
}

function countRemainingDestructibleBricks(world: GameWorld): number {
  let count = 0;
  for (let i = 0; i < world.bricks.length; i++) {
    if (world.bricks[i].destructible && world.bricks[i].hp > 0) count++;
  }
  return count;
}

function finalizeRunSummary(world: GameWorld, outcome: 'victory' | 'gameover'): void {
  const stage = STAGES[Math.min(world.stageIndex, STAGES.length - 1)] ?? STAGES[0];
  world.summary = {
    outcome,
    score: world.score,
    bestScore: world.bestScore,
    stageNumber: world.stageIndex + 1,
    totalStages: STAGES.length,
    stageName: stage.name,
    maxCombo: world.maxCombo,
    bricksBroken: world.bricksBroken,
    elapsedSeconds: Math.round(world.elapsedSeconds),
    difficulty: world.difficulty,
  };
}

function updateEffects(world: GameWorld, dt: number): void {
  if (world.shakeTrauma > 0) {
    world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 2.4);
  }
  if (world.paddle.hitRecoil > 0) {
    world.paddle.hitRecoil = Math.max(0, world.paddle.hitRecoil - dt * 32);
  }
  if (world.shieldFlash > 0) {
    world.shieldFlash = Math.max(0, world.shieldFlash - dt * 2.2);
  }

  for (let i = 0; i < world.bricks.length; i++) {
    if (world.bricks[i].hitFlash > 0) {
      world.bricks[i].hitFlash = Math.max(0, world.bricks[i].hitFlash - dt);
    }
  }

  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vRot * dt;
  }

  for (let i = 0; i < world.shockwaves.length; i++) {
    const sw = world.shockwaves[i];
    if (!sw.active) continue;
    sw.life -= dt;
    if (sw.life <= 0) {
      sw.active = false;
      continue;
    }
    const progress = 1 - sw.life / sw.maxLife;
    sw.radius = 12 + (sw.maxRadius - 12) * (1 - Math.pow(1 - progress, 3));
  }

  for (let i = 0; i < world.popups.length; i++) {
    const pop = world.popups[i];
    if (!pop.active) continue;
    pop.life -= dt;
    if (pop.life <= 0) {
      pop.active = false;
      continue;
    }
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.25, dt);
  }
}

export function stepWorld(world: GameWorld, rawDt: number, input: InputState): GameAudioEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: GameAudioEvent[] = [];

  if (world.mode === 'paused' || world.mode === 'victory' || world.mode === 'gameover') {
    updateEffects(world, dt);
    return events;
  }

  // Always update visual juice even during hitstop
  updateEffects(world, dt);

  if (world.mode === 'stage_clear') {
    world.stageClearTimer -= dt;
    if (world.stageClearTimer <= 0) {
      if (world.stageIndex + 1 < STAGES.length) {
        loadStage(world, world.stageIndex + 1);
        world.mode = 'playing';
      } else {
        finalizeRunSummary(world, 'victory');
        world.mode = 'victory';
        events.push({ type: 'victory' });
      }
    }
    return events;
  }

  // Brief defeat beat before transitioning to Game Over modal
  if (world.defeatDelay > 0) {
    world.defeatDelay -= dt;
    if (world.defeatDelay <= 0) {
      finalizeRunSummary(world, 'gameover');
      world.mode = 'gameover';
      events.push({ type: 'gameover' });
    }
    return events;
  }

  if (world.hitstop > 0) {
    world.hitstop = Math.max(0, world.hitstop - dt);
    return events;
  }

  const isAttract = world.mode === 'title';

  if (!isAttract) {
    world.elapsedSeconds += dt;
  }

  // Update power-up timers
  if (!isAttract) {
    if (world.timers.expand > 0) {
      world.timers.expand = Math.max(0, world.timers.expand - dt);
      if (world.timers.expand === 0) {
        world.paddle.targetWidth = world.paddle.baseWidth;
      }
    }
    if (world.timers.pierce > 0) {
      world.timers.pierce = Math.max(0, world.timers.pierce - dt);
      if (world.timers.pierce === 0) {
        for (let i = 0; i < world.balls.length; i++) {
          world.balls[i].pierceActive = false;
        }
      }
    }
    if (world.timers.slow > 0) {
      world.timers.slow = Math.max(0, world.timers.slow - dt);
      if (world.timers.slow === 0) {
        const normalSpeed = getStageBallSpeed(world.stageIndex, world.difficulty, false);
        for (let i = 0; i < world.balls.length; i++) {
          const b = world.balls[i];
          b.speed = normalSpeed;
          if (!b.stuckToPaddle) {
            const mag = Math.hypot(b.vx, b.vy) || 1;
            b.vx = (b.vx / mag) * normalSpeed;
            b.vy = (b.vy / mag) * normalSpeed;
          }
        }
      }
    }
  }

  // Smooth paddle width transition
  const prevWidth = world.paddle.width;
  world.paddle.width += (world.paddle.targetWidth - world.paddle.width) * Math.min(1, dt * 12);
  if (Math.abs(world.paddle.width - prevWidth) > 0.001) {
    world.paddle.x -= (world.paddle.width - prevWidth) * 0.5;
  }

  // Paddle movement
  const minPaddleX = ARENA_PADDING_X + 6;
  const maxPaddleX = WORLD_WIDTH - ARENA_PADDING_X - 6 - world.paddle.width;
  const prevPaddleX = world.paddle.x;

  if (isAttract) {
    // Autonomous attract-mode AI gently tracks lowest downward ball
    const targetBall = world.balls[0];
    if (targetBall) {
      const desiredX = targetBall.x - world.paddle.width * 0.5 + Math.sin(world.elapsedSeconds * 1.4) * 26;
      const diff = desiredX - world.paddle.x;
      world.paddle.x += diff * Math.min(1, dt * 8.5);
    }
  } else {
    const keyDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (keyDir !== 0) {
      const paddleKeySpeed = 660;
      world.paddle.x += keyDir * paddleKeySpeed * dt;
    } else if (input.pointerActive) {
      const desiredX = input.pointerX - world.paddle.width * 0.5;
      world.paddle.x += (desiredX - world.paddle.x) * Math.min(1, dt * 28);
    }
  }

  world.paddle.x = Math.max(minPaddleX, Math.min(maxPaddleX, world.paddle.x));
  world.paddle.vx = dt > 0 ? (world.paddle.x - prevPaddleX) / dt : 0;

  // Sweep aiming arc when ball is docked
  const hasDocked = world.balls.some((b) => b.stuckToPaddle);
  if (hasDocked && !isAttract) {
    world.aimAngle += world.aimDir * 1.05 * dt;
    const minAim = -Math.PI / 2 - 0.72;
    const maxAim = -Math.PI / 2 + 0.72;
    if (world.aimAngle > maxAim) {
      world.aimAngle = maxAim;
      world.aimDir = -1;
    } else if (world.aimAngle < minAim) {
      world.aimAngle = minAim;
      world.aimDir = 1;
    }

    if (input.launchJustPressed) {
      launchDockedBalls(world, events);
    }
  }

  // Move balls with sub-steps to prevent tunneling
  const subSteps = 3;
  const subDt = dt / subSteps;
  const leftWall = ARENA_PADDING_X;
  const rightWall = WORLD_WIDTH - ARENA_PADDING_X;
  const topWall = ARENA_TOP;

  for (let bIdx = world.balls.length - 1; bIdx >= 0; bIdx--) {
    const ball = world.balls[bIdx];

    if (ball.stuckToPaddle) {
      ball.x = world.paddle.x + world.paddle.width * 0.5 + ball.stuckOffset;
      ball.y = world.paddle.y - ball.radius - 1;
      ball.trailCount = 0;
      continue;
    }

    // Update trail ring
    for (let t = TRAIL_LENGTH - 1; t > 0; t--) {
      ball.trail[t].x = ball.trail[t - 1].x;
      ball.trail[t].y = ball.trail[t - 1].y;
    }
    ball.trail[0].x = ball.x;
    ball.trail[0].y = ball.y;
    if (ball.trailCount < TRAIL_LENGTH) ball.trailCount++;

    let ballLost = false;

    for (let s = 0; s < subSteps; s++) {
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Wall collisions
      if (ball.x - ball.radius < leftWall) {
        ball.x = leftWall + ball.radius;
        ball.vx = Math.abs(ball.vx);
        if (!isAttract) events.push({ type: 'wall' });
      } else if (ball.x + ball.radius > rightWall) {
        ball.x = rightWall - ball.radius;
        ball.vx = -Math.abs(ball.vx);
        if (!isAttract) events.push({ type: 'wall' });
      }

      if (ball.y - ball.radius < topWall) {
        ball.y = topWall + ball.radius;
        ball.vy = Math.abs(ball.vy);
        if (!isAttract) events.push({ type: 'wall' });
      }

      // Paddle collision
      if (
        ball.vy > 0 &&
        ball.y + ball.radius >= world.paddle.y &&
        ball.y - ball.radius <= world.paddle.y + world.paddle.height &&
        ball.x + ball.radius >= world.paddle.x - 2 &&
        ball.x - ball.radius <= world.paddle.x + world.paddle.width + 2
      ) {
        resolveBallPaddleBounce(ball, world.paddle);
        world.paddle.hitRecoil = 5.5;
        if (!isAttract) {
          world.combo = 0;
          events.push({ type: 'paddle' });
          spawnParticles(world, ball.x, world.paddle.y, 5, '#E5C687', 50, 140, 'spark');
        }
      }

      // Brick collisions
      for (let i = 0; i < world.bricks.length; i++) {
        const brick = world.bricks[i];
        if (brick.hp <= 0) continue;

        const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
        const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq <= ball.radius * ball.radius) {
          const shouldPierce = ball.pierceActive && brick.destructible && brick.hp <= 1;

          if (!shouldPierce) {
            const overlapLeft = ball.x + ball.radius - brick.x;
            const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
            const overlapTop = ball.y + ball.radius - brick.y;
            const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);
            const minOverlapX = Math.min(overlapLeft, overlapRight);
            const minOverlapY = Math.min(overlapTop, overlapBottom);

            if (minOverlapX < minOverlapY) {
              ball.vx = overlapLeft < overlapRight ? -Math.abs(ball.vx) : Math.abs(ball.vx);
              ball.x += overlapLeft < overlapRight ? -minOverlapX : minOverlapX;
            } else {
              ball.vy = overlapTop < overlapBottom ? -Math.abs(ball.vy) : Math.abs(ball.vy);
              ball.y += overlapTop < overlapBottom ? -minOverlapY : minOverlapY;
            }
            enforceMinVerticalVelocity(ball);
          }

          if (brick.destructible) {
            damageBrick(world, brick, ball.pierceActive ? 2 : 1, isAttract ? [] : events, false);
          } else {
            brick.hitFlash = 0.09;
            spawnParticles(world, closestX, closestY, 5, '#C9A465', 60, 150, 'spark');
            if (!isAttract) events.push({ type: 'armor' });
          }

          if (!shouldPierce) break;
        }
      }

      // Bottom boundary / Shield
      if (ball.y + ball.radius >= WORLD_HEIGHT - 12) {
        if (isAttract) {
          ball.y = WORLD_HEIGHT - 14 - ball.radius;
          ball.vy = -Math.abs(ball.vy);
        } else if (world.shieldActive) {
          world.shieldActive = false;
          world.shieldFlash = 0.65;
          ball.y = WORLD_HEIGHT - 14 - ball.radius;
          ball.vy = -Math.abs(ball.vy);
          world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.25);
          spawnParticles(world, ball.x, WORLD_HEIGHT - 14, 14, '#E5C687', 90, 230, 'spark');
          spawnPopup(world, ball.x, WORLD_HEIGHT - 44, '護盾反彈!', '#E5C687');
          events.push({ type: 'shield' });
        } else if (ball.y - ball.radius > WORLD_HEIGHT + 16) {
          ballLost = true;
          break;
        }
      }
    }

    if (ballLost) {
      world.balls.splice(bIdx, 1);
    }
  }

  // Attract mode rebuilds showcase formation if depleted
  if (isAttract) {
    if (countRemainingDestructibleBricks(world) < 6) {
      const { bricks, nextId } = buildBricksForStage(ATTRACT_STAGE, world.nextEntityId);
      world.bricks = bricks;
      world.nextEntityId = nextId;
    }
    return events;
  }

  // Update falling power-ups
  for (let i = world.powerUps.length - 1; i >= 0; i--) {
    const drop = world.powerUps[i];
    drop.y += drop.vy * dt;
    drop.pulse += dt * 5;

    const hitPaddle =
      drop.y + drop.height * 0.5 >= world.paddle.y &&
      drop.y - drop.height * 0.5 <= world.paddle.y + world.paddle.height &&
      drop.x + drop.width * 0.5 >= world.paddle.x &&
      drop.x - drop.width * 0.5 <= world.paddle.x + world.paddle.width;

    if (hitPaddle) {
      applyPowerUp(world, drop.type, drop.x, world.paddle.y, events);
      world.powerUps.splice(i, 1);
      continue;
    }

    if (drop.y - drop.height > WORLD_HEIGHT + 24) {
      world.powerUps.splice(i, 1);
    }
  }

  // Check stage clear
  if (countRemainingDestructibleBricks(world) === 0) {
    const stageBonus = (world.stageIndex + 1) * 300;
    world.score += stageBonus;
    if (world.score > world.bestScore) world.bestScore = world.score;
    world.mode = 'stage_clear';
    world.stageClearTimer = 1.65;
    world.powerUps = [];
    spawnShockwave(world, WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.42, 260, '#E5C687');
    spawnPopup(world, WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.42, `過關獎勵 +${stageBonus}`, '#F4C96B', '', 1.25);
    events.push({ type: 'stage_clear' });
    return events;
  }

  // Check ball loss
  if (world.balls.length === 0) {
    world.lives -= 1;
    world.combo = 0;
    world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.5);
    world.timers.pierce = 0;
    world.timers.expand = 0;
    world.timers.slow = 0;
    world.paddle.targetWidth = world.paddle.baseWidth;
    events.push({ type: 'life_lost' });

    if (world.lives <= 0) {
      world.lives = 0;
      world.defeatDelay = 0.52;
    } else {
      world.balls.push(createDockedBall(world, 0));
    }
  }

  return events;
}

export function getBodyDatasetState(mode: GameWorld['mode']): BodyDatasetState {
  if (mode === 'title') return 'title';
  if (mode === 'paused') return 'paused';
  if (mode === 'gameover' || mode === 'victory') return 'gameover';
  return 'playing';
}

export function extractHudSnapshot(world: GameWorld): HudSnapshot {
  const stage = STAGES[Math.min(world.stageIndex, STAGES.length - 1)] ?? STAGES[0];
  let bricksRemaining = 0;
  let bricksTotal = 0;
  for (let i = 0; i < world.bricks.length; i++) {
    if (world.bricks[i].destructible) {
      bricksTotal++;
      if (world.bricks[i].hp > 0) bricksRemaining++;
    }
  }

  return {
    mode: world.mode,
    bodyState: getBodyDatasetState(world.mode),
    score: world.score,
    bestScore: world.bestScore,
    lives: world.lives,
    maxLives: world.maxLives,
    stageIndex: world.stageIndex,
    totalStages: STAGES.length,
    stageName: stage.name,
    combo: world.combo,
    maxCombo: world.maxCombo,
    bricksRemaining,
    bricksTotal,
    shieldActive: world.shieldActive,
    timers: {
      expand: Math.ceil(world.timers.expand),
      pierce: Math.ceil(world.timers.pierce),
      slow: Math.ceil(world.timers.slow),
    },
    difficulty: world.difficulty,
    hasDockedBall: world.balls.some((b) => b.stuckToPaddle),
    summary: world.summary,
  };
}
