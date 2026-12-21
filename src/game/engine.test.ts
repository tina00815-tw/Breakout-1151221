import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPowerUp,
  computeBrickPoints,
  computeComboMultiplier,
  createInitialWorld,
  damageBrick,
  extractHudSnapshot,
  launchDockedBalls,
  resolveBallPaddleBounce,
  startNewGame,
  stepWorld,
} from './engine';
import { buildBricksForStage, STAGES } from './levels';
import { InputState, WORLD_HEIGHT, WORLD_WIDTH } from './types';

function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    pointerActive: false,
    pointerX: WORLD_WIDTH * 0.5,
    launchJustPressed: false,
  };
}

test('all 5 stages build valid destructible formations within arena bounds', () => {
  assert.equal(STAGES.length, 5);
  for (const stage of STAGES) {
    const { bricks } = buildBricksForStage(stage, 1);
    const destructible = bricks.filter((b) => b.destructible);
    assert.ok(destructible.length >= 20, `Stage ${stage.id} should have enough bricks`);
    for (const brick of bricks) {
      assert.ok(brick.x >= 20 && brick.x + brick.width <= WORLD_WIDTH - 20);
      assert.ok(brick.y >= 40 && brick.y + brick.height <= WORLD_HEIGHT - 160);
    }
  }
});

test('combo multiplier scales smoothly and caps at 4x', () => {
  assert.equal(computeComboMultiplier(0), 1);
  assert.equal(computeComboMultiplier(1), 1);
  assert.equal(computeComboMultiplier(4), 1.5);
  assert.equal(computeComboMultiplier(7), 2);
  assert.equal(computeComboMultiplier(40), 4);
  assert.equal(computeBrickPoints(100, 7), 200);
});

test('startNewGame initializes docked ball that survives indefinitely without input', () => {
  const world = createInitialWorld(0, 'standard', 100);
  startNewGame(world);

  assert.equal(world.mode, 'playing');
  assert.equal(world.lives, 3);
  assert.equal(world.balls.length, 1);
  assert.equal(world.balls[0].stuckToPaddle, true);

  // Step 3 full seconds without input
  for (let i = 0; i < 180; i++) {
    stepWorld(world, 1 / 60, emptyInput());
  }

  assert.equal(world.mode, 'playing');
  assert.equal(world.lives, 3);
  assert.equal(world.balls.length, 1);
  assert.equal(world.balls[0].stuckToPaddle, true);
});

test('launchDockedBalls releases ball upward and paddle bounce reflects by offset', () => {
  const world = createInitialWorld(0, 'standard', 101);
  startNewGame(world);

  const events: ReturnType<typeof stepWorld> = [];
  const launched = launchDockedBalls(world, events);
  assert.equal(launched, true);
  assert.equal(world.balls[0].stuckToPaddle, false);
  assert.ok(world.balls[0].vy < 0, 'Ball should move upward upon launch');

  // Test left vs right paddle bounce symmetry
  const ball = world.balls[0];
  ball.x = world.paddle.x + world.paddle.width * 0.15;
  resolveBallPaddleBounce(ball, world.paddle);
  assert.ok(ball.vx < 0 && ball.vy < 0, 'Left edge hit should bounce up-left');

  ball.x = world.paddle.x + world.paddle.width * 0.85;
  resolveBallPaddleBounce(ball, world.paddle);
  assert.ok(ball.vx > 0 && ball.vy < 0, 'Right edge hit should bounce up-right');
});

test('blaze brick chain explosion damages neighboring bricks and updates score & combo', () => {
  const world = createInitialWorld(0, 'standard', 102);
  startNewGame(world);

  const blaze = world.bricks.find((b) => b.kind === 'blaze');
  assert.ok(blaze, 'Stage 1 must contain a blaze brick');

  const adjacentBefore = world.bricks.filter(
    (b) =>
      b.id !== blaze.id &&
      b.destructible &&
      b.hp > 0 &&
      Math.abs(b.row - blaze.row) <= 1 &&
      Math.abs(b.col - blaze.col) <= 1
  );
  assert.ok(adjacentBefore.length > 0);

  const events: ReturnType<typeof stepWorld> = [];
  damageBrick(world, blaze, 1, events);

  assert.equal(blaze.hp, 0);
  assert.ok(world.score > blaze.scoreValue, 'Chain blast should award points for neighbors too');
  assert.ok(world.combo >= 2, 'Chain blast should advance combo');
  assert.ok(world.hitstop > 0, 'Blaze explosion should trigger sim hitstop');
  assert.ok(
    adjacentBefore.some((b) => b.hp < b.maxHp),
    'Neighboring bricks should take blast damage'
  );
});

test('power-ups apply expand, multi-ball, pierce, slow, shield, and extra life correctly', () => {
  const world = createInitialWorld(0, 'standard', 103);
  startNewGame(world);
  const events: ReturnType<typeof stepWorld> = [];
  launchDockedBalls(world, events);

  const baseWidth = world.paddle.baseWidth;
  applyPowerUp(world, 'expand', 400, 600, events);
  assert.ok(world.paddle.targetWidth > baseWidth);
  assert.ok(world.timers.expand > 0);

  applyPowerUp(world, 'multi', 400, 600, events);
  assert.equal(world.balls.length, 3);

  applyPowerUp(world, 'pierce', 400, 600, events);
  assert.ok(world.balls.every((b) => b.pierceActive));

  const speedBeforeSlow = world.balls[0].speed;
  applyPowerUp(world, 'slow', 400, 600, events);
  assert.ok(world.balls[0].speed < speedBeforeSlow);

  applyPowerUp(world, 'shield', 400, 600, events);
  assert.equal(world.shieldActive, true);

  applyPowerUp(world, 'life', 400, 600, events);
  assert.equal(world.lives, 4);
});

test('shield saves a missed ball once, and losing all lives enters gameover with frozen summary', () => {
  const world = createInitialWorld(0, 'standard', 104);
  startNewGame(world);
  world.lives = 1;
  world.shieldActive = true;

  // Position active ball falling toward bottom floor
  const ball = world.balls[0];
  ball.stuckToPaddle = false;
  ball.x = 200;
  ball.y = WORLD_HEIGHT - 22;
  ball.vx = 0;
  ball.vy = 420;

  stepWorld(world, 0.04, emptyInput());
  assert.equal(world.shieldActive, false, 'Shield should be consumed on bounce');
  assert.ok(world.balls[0].vy < 0, 'Ball should bounce upward off shield');
  assert.equal(world.lives, 1);

  // Now drop the ball again without shield to trigger defeat
  world.balls[0].y = WORLD_HEIGHT + 24;
  world.balls[0].vy = 420;
  stepWorld(world, 0.04, emptyInput());
  assert.equal(world.lives, 0);
  assert.ok(world.defeatDelay > 0);

  // Advance past defeat beat
  for (let i = 0; i < 20; i++) {
    stepWorld(world, 0.04, emptyInput());
  }

  assert.equal(world.mode, 'gameover');
  assert.ok(world.summary !== null);
  assert.equal(world.summary?.outcome, 'gameover');
  assert.equal(extractHudSnapshot(world).bodyState, 'gameover');
});

test('clearing final destructible brick triggers stage_clear and advances stage', () => {
  const world = createInitialWorld(0, 'standard', 105);
  startNewGame(world);

  // Clear all bricks except one
  const destructibles = world.bricks.filter((b) => b.destructible);
  for (let i = 1; i < destructibles.length; i++) {
    destructibles[i].hp = 0;
  }
  destructibles[0].hp = 0;

  stepWorld(world, 0.016, emptyInput());
  assert.equal(world.mode, 'stage_clear');
  assert.ok(world.score >= 300, 'Stage bonus should be awarded');

  // Advance past stage clear timer
  for (let i = 0; i < 50; i++) {
    stepWorld(world, 0.04, emptyInput());
  }
  assert.equal(world.mode, 'playing');
  assert.equal(world.stageIndex, 1);
});
