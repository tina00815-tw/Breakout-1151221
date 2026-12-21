export type GameModeState = 'title' | 'playing' | 'paused' | 'stage_clear' | 'victory' | 'gameover';

export type BodyDatasetState = 'title' | 'playing' | 'paused' | 'gameover';

export type DifficultyId = 'standard' | 'challenge';

export type BrickKind =
  | 'terracotta'
  | 'amber'
  | 'jade'
  | 'cobalt'
  | 'steel'
  | 'blaze'
  | 'obsidian';

export type PowerUpType = 'expand' | 'multi' | 'pierce' | 'slow' | 'shield' | 'life';

export interface Brick {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  scoreValue: number;
  destructible: boolean;
  hitFlash: number;
  dropChance: number;
}

export interface BallTrailPoint {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  stuckToPaddle: boolean;
  stuckOffset: number;
  pierceActive: boolean;
  trail: BallTrailPoint[];
  trailCount: number;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  targetWidth: number;
  baseWidth: number;
  height: number;
  vx: number;
  hitRecoil: number;
}

export interface PowerUpDrop {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  pulse: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'shard' | 'spark' | 'ring';
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ActivePowerUpTimers {
  expand: number;
  pierce: number;
  slow: number;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  speedMultiplier: number;
  layout: string[];
}

export interface GameAudioEvent {
  type:
    | 'paddle'
    | 'wall'
    | 'brick'
    | 'armor'
    | 'blaze'
    | 'powerup'
    | 'shield'
    | 'life_lost'
    | 'stage_clear'
    | 'victory'
    | 'gameover'
    | 'launch';
  combo?: number;
  pitchScale?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  pointerActive: boolean;
  pointerX: number;
  launchJustPressed: boolean;
}

export interface RunSummarySnapshot {
  outcome: 'victory' | 'gameover';
  score: number;
  bestScore: number;
  stageNumber: number;
  totalStages: number;
  stageName: string;
  maxCombo: number;
  bricksBroken: number;
  elapsedSeconds: number;
  difficulty: DifficultyId;
}

export interface HudSnapshot {
  mode: GameModeState;
  bodyState: BodyDatasetState;
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  stageIndex: number;
  totalStages: number;
  stageName: string;
  combo: number;
  maxCombo: number;
  bricksRemaining: number;
  bricksTotal: number;
  shieldActive: boolean;
  timers: ActivePowerUpTimers;
  difficulty: DifficultyId;
  hasDockedBall: boolean;
  summary: RunSummarySnapshot | null;
}

export interface GameWorld {
  mode: GameModeState;
  difficulty: DifficultyId;
  stageIndex: number;
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  combo: number;
  maxCombo: number;
  bricksBroken: number;
  elapsedSeconds: number;
  aimAngle: number;
  aimDir: number;
  hitstop: number;
  shakeTrauma: number;
  defeatDelay: number;
  stageClearTimer: number;
  shieldActive: boolean;
  shieldFlash: number;
  timers: ActivePowerUpTimers;
  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  powerUps: PowerUpDrop[];
  particles: Particle[];
  particleCursor: number;
  shockwaves: Shockwave[];
  shockwaveCursor: number;
  popups: FloatingPopup[];
  popupCursor: number;
  nextEntityId: number;
  rngState: number;
  summary: RunSummarySnapshot | null;
}

export const WORLD_WIDTH = 860;
export const WORLD_HEIGHT = 680;
export const ARENA_PADDING_X = 24;
export const ARENA_TOP = 24;
export const PADDLE_Y = 626;
export const PADDLE_HEIGHT = 16;
export const BALL_RADIUS = 8;
export const BASE_BALL_SPEED = 450;
export const MAX_LIVES = 5;
export const INITIAL_LIVES = 3;
export const MAX_PARTICLES = 220;
export const MAX_SHOCKWAVES = 16;
export const MAX_POPUPS = 24;
