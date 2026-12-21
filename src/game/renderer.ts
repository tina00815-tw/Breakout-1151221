import { BRICK_MATERIALS, POWERUP_SPECS } from './levels';
import {
  ARENA_PADDING_X,
  ARENA_TOP,
  BALL_RADIUS,
  Brick,
  BrickKind,
  GameWorld,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

let bgCacheCanvas: HTMLCanvasElement | null = null;
const brickSpriteCache = new Map<string, HTMLCanvasElement>();
let normalBallSprite: HTMLCanvasElement | null = null;
let pierceBallSprite: HTMLCanvasElement | null = null;

function getArenaBackgroundCache(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (bgCacheCanvas) return bgCacheCanvas;

  const off = document.createElement('canvas');
  off.width = WORLD_WIDTH;
  off.height = WORLD_HEIGHT;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  // Outer bezel slate
  ctx.fillStyle = '#0B111E';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const arenaX = ARENA_PADDING_X;
  const arenaY = ARENA_TOP;
  const arenaW = WORLD_WIDTH - ARENA_PADDING_X * 2;
  const arenaH = WORLD_HEIGHT - ARENA_TOP - 12;

  // Recessed tabletop slate fill
  const bgGrad = ctx.createLinearGradient(0, arenaY, 0, arenaY + arenaH);
  bgGrad.addColorStop(0, '#141F35');
  bgGrad.addColorStop(0.52, '#0F1728');
  bgGrad.addColorStop(1, '#0C1220');
  drawRoundedRect(ctx, arenaX, arenaY, arenaW, arenaH, 10);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Subtle architectural engraved drafting grid
  ctx.save();
  drawRoundedRect(ctx, arenaX, arenaY, arenaW, arenaH, 10);
  ctx.clip();

  ctx.strokeStyle = 'rgba(201, 164, 101, 0.05)';
  ctx.lineWidth = 1;
  const step = 44;
  ctx.beginPath();
  for (let x = arenaX + step; x < arenaX + arenaW; x += step) {
    ctx.moveTo(x + 0.5, arenaY);
    ctx.lineTo(x + 0.5, arenaY + arenaH);
  }
  for (let y = arenaY + step; y < arenaY + arenaH; y += step) {
    ctx.moveTo(arenaX, y + 0.5);
    ctx.lineTo(arenaX + arenaW, y + 0.5);
  }
  ctx.stroke();

  // Subtle center medallion geometry
  ctx.strokeStyle = 'rgba(201, 164, 101, 0.055)';
  ctx.beginPath();
  ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.52, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.52, 152, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle top studio spotlight reflection
  const topSheen = ctx.createRadialGradient(
    WORLD_WIDTH * 0.5,
    arenaY - 30,
    20,
    WORLD_WIDTH * 0.5,
    arenaY + 80,
    360
  );
  topSheen.addColorStop(0, 'rgba(245, 240, 230, 0.06)');
  topSheen.addColorStop(1, 'rgba(245, 240, 230, 0)');
  ctx.fillStyle = topSheen;
  ctx.fillRect(arenaX, arenaY, arenaW, 280);

  ctx.restore();

  // Recessed metallic outer border
  drawRoundedRect(ctx, arenaX, arenaY, arenaW, arenaH, 10);
  ctx.strokeStyle = 'rgba(201, 164, 101, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brass corner brackets
  const bLen = 18;
  ctx.strokeStyle = '#C9A465';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const corners = [
    [arenaX + 1, arenaY + 1, 1, 1],
    [arenaX + arenaW - 1, arenaY + 1, -1, 1],
    [arenaX + 1, arenaY + arenaH - 1, 1, -1],
    [arenaX + arenaW - 1, arenaY + arenaH - 1, -1, -1],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy, dx, dy] = corners[i];
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * bLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * bLen, cy);
    ctx.stroke();
  }

  // Side-wall accent notches
  ctx.fillStyle = 'rgba(201, 164, 101, 0.26)';
  for (let y = arenaY + 110; y < arenaY + arenaH - 100; y += 120) {
    ctx.fillRect(arenaX - 3, y, 3, 24);
    ctx.fillRect(arenaX + arenaW, y, 3, 24);
  }

  bgCacheCanvas = off;
  return off;
}

function getBrickSprite(kind: BrickKind, width: number, height: number, damageLevel: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = Math.round(width);
  const h = Math.round(height);
  const key = `${kind}:${w}x${h}:d${damageLevel}`;
  const existing = brickSpriteCache.get(key);
  if (existing) return existing;

  const pad = 4;
  const off = document.createElement('canvas');
  off.width = w + pad * 2;
  off.height = h + pad * 2 + 2;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const mat = BRICK_MATERIALS[kind];
  const x = pad;
  const y = pad;

  // Ground drop shadow
  drawRoundedRect(ctx, x + 1, y + 3, w, h, 4);
  ctx.fillStyle = 'rgba(5, 8, 15, 0.55)';
  ctx.fill();

  // Base ceramic body
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = mat.baseColor;
  ctx.fill();

  // Top bevel glaze highlight
  ctx.fillStyle = mat.topHighlight;
  ctx.fillRect(x + 3, y + 1.5, w - 6, 3.5);

  // Bottom recessed bevel shade
  ctx.fillStyle = mat.bottomShade;
  ctx.fillRect(x + 2, y + h - 4.5, w - 4, 3.5);

  // Inner subtle gloss strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(x + 5, y + 6, Math.max(8, w * 0.42), 2);

  // Structural motifs by brick type (non-hue-only differentiation)
  if (kind === 'cobalt') {
    ctx.strokeStyle = 'rgba(245, 240, 230, 0.28)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, x + 4.5, y + 4.5, w - 9, h - 9, 2);
    ctx.stroke();
  } else if (kind === 'steel') {
    ctx.fillStyle = '#D2DCE8';
    const inset = 5;
    ctx.beginPath();
    ctx.arc(x + inset, y + inset, 1.5, 0, Math.PI * 2);
    ctx.arc(x + w - inset, y + inset, 1.5, 0, Math.PI * 2);
    ctx.arc(x + inset, y + h - inset, 1.5, 0, Math.PI * 2);
    ctx.arc(x + w - inset, y + h - inset, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x + 9, y + h * 0.5 - 1, w - 18, 2);
  } else if (kind === 'blaze') {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const r = 6.2;
    ctx.fillStyle = '#F7C95C';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 1.15, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 1.15, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF6DC';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'obsidian') {
    ctx.save();
    drawRoundedRect(ctx, x + 2, y + 2, w - 4, h - 4, 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(201, 164, 101, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let sx = x - h; sx < x + w + h; sx += 10) {
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + h, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Fracture crack lines for damaged multi-HP bricks
  if (damageLevel > 0) {
    ctx.strokeStyle = 'rgba(12, 16, 26, 0.84)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28, y + 1);
    ctx.lineTo(x + w * 0.42, y + h * 0.48);
    ctx.lineTo(x + w * 0.34, y + h - 2);
    if (damageLevel >= 2) {
      ctx.moveTo(x + w * 0.42, y + h * 0.48);
      ctx.lineTo(x + w * 0.68, y + h * 0.32);
      ctx.lineTo(x + w * 0.78, y + h - 2);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28 + 1, y + 2);
    ctx.lineTo(x + w * 0.42 + 1, y + h * 0.48);
    ctx.stroke();
  }

  // Crisp outer outline
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.strokeStyle = mat.borderColor;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  brickSpriteCache.set(key, off);
  return off;
}

function getBallSprite(pierce: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (pierce && pierceBallSprite) return pierceBallSprite;
  if (!pierce && normalBallSprite) return normalBallSprite;

  const r = BALL_RADIUS;
  const pad = 6;
  const size = (r + pad) * 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const cx = size * 0.5;
  const cy = size * 0.5;

  if (pierce) {
    ctx.fillStyle = 'rgba(245, 133, 105, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.15, cx, cy, r);
  if (pierce) {
    grad.addColorStop(0, '#FFF8E7');
    grad.addColorStop(0.55, '#F58569');
    grad.addColorStop(1, '#B83326');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.6, '#EFE6D2');
    grad.addColorStop(1, '#A99672');
  }

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 22, 34, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (pierce) {
    pierceBallSprite = off;
  } else {
    normalBallSprite = off;
  }
  return off;
}

function drawArenaBackground(ctx: CanvasRenderingContext2D): void {
  const cached = getArenaBackgroundCache();
  if (cached) {
    ctx.drawImage(cached, 0, 0);
  } else {
    ctx.fillStyle = '#0F1728';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
}

function drawBrick(ctx: CanvasRenderingContext2D, brick: Brick): void {
  const damageLevel = brick.destructible ? Math.max(0, brick.maxHp - brick.hp) : 0;
  const sprite = getBrickSprite(brick.kind, brick.width, brick.height, damageLevel);
  if (sprite) {
    ctx.drawImage(sprite, Math.round(brick.x) - 4, Math.round(brick.y) - 4);
  } else {
    ctx.fillStyle = BRICK_MATERIALS[brick.kind].baseColor;
    ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
  }

  if (brick.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 252, 244, ${Math.min(0.85, brick.hitFlash * 8)})`;
    ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
  }
}

function drawPaddle(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const { paddle, timers } = world;
  const x = Math.round(paddle.x);
  const y = Math.round(paddle.y + paddle.hitRecoil * 0.65);
  const w = Math.round(paddle.width);
  const h = paddle.height;
  const expanded = timers.expand > 0;

  // Paddle soft floor shadow
  drawRoundedRect(ctx, x + 2, y + 6, w, h, 8);
  ctx.fillStyle = 'rgba(4, 7, 14, 0.6)';
  ctx.fill();

  // Metallic slate-brass paddle chassis (layered solid bands — crisp & zero shader alloc)
  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#B8A98E';
  ctx.fill();

  ctx.fillStyle = '#E8DFCE';
  ctx.fillRect(x + 8, y + 1.5, w - 16, 4);

  ctx.fillStyle = '#6B604F';
  ctx.fillRect(x + 6, y + h - 5.5, w - 12, 4);

  // End caps
  const capW = 14;
  ctx.fillStyle = expanded ? '#2E9E76' : '#C9A465';
  drawRoundedRect(ctx, x + 1, y + 1, capW, h - 2, 7);
  ctx.fill();
  drawRoundedRect(ctx, x + w - capW - 1, y + 1, capW, h - 2, 7);
  ctx.fill();

  // Center core recessed inlay
  const coreW = Math.min(48, w * 0.34);
  const coreX = x + (w - coreW) * 0.5;
  drawRoundedRect(ctx, coreX, y + 4, coreW, h - 8, 4);
  ctx.fillStyle = expanded ? '#62C9A2' : '#F5F0E6';
  ctx.fill();

  // Outer silhouette stroke
  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.strokeStyle = '#1E2534';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawBalls(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (let i = 0; i < world.balls.length; i++) {
    const ball = world.balls[i];

    // Draw aiming guide if ball is docked in active play
    if (ball.stuckToPaddle && world.mode === 'playing') {
      const rayLen = 84;
      const ex = ball.x + Math.cos(world.aimAngle) * rayLen;
      const ey = ball.y + Math.sin(world.aimAngle) * rayLen;

      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(229, 198, 135, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y - 2);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#F4C96B';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 13px "Noto Sans TC", "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245, 240, 230, 0.82)';
      ctx.fillText('按空白鍵或點擊發球', WORLD_WIDTH * 0.5, world.paddle.y - 52);
      ctx.restore();
    }

    // Tapered motion trail
    if (ball.trailCount > 1) {
      for (let t = ball.trailCount - 1; t >= 1; t--) {
        const pt = ball.trail[t];
        const ratio = 1 - t / ball.trailCount;
        ctx.fillStyle = ball.pierceActive
          ? `rgba(245, 133, 105, ${ratio * 0.36})`
          : `rgba(244, 201, 107, ${ratio * 0.24})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.radius * (0.4 + ratio * 0.52), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const sprite = getBallSprite(ball.pierceActive);
    if (sprite) {
      const half = sprite.width * 0.5;
      ctx.drawImage(sprite, ball.x - half, ball.y - half);
    } else {
      ctx.fillStyle = '#F5F0E6';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPowerUps(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (let i = 0; i < world.powerUps.length; i++) {
    const drop = world.powerUps[i];
    const spec = POWERUP_SPECS[drop.type];
    const x = drop.x - drop.width * 0.5;
    const y = drop.y - drop.height * 0.5;

    drawRoundedRect(ctx, x + 1, y + 3, drop.width, drop.height, 6);
    ctx.fillStyle = 'rgba(5, 8, 15, 0.55)';
    ctx.fill();

    drawRoundedRect(ctx, x, y, drop.width, drop.height, 6);
    ctx.fillStyle = spec.bgColor;
    ctx.fill();
    ctx.strokeStyle = spec.borderColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x + 5, y + 2, drop.width - 10, 2);

    ctx.fillStyle = spec.accentColor;
    ctx.font = '700 12px "Noto Sans TC", "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${spec.shortGlyph} ${spec.label}`, drop.x, drop.y + 0.5);
  }
}

function drawShieldBarrier(ctx: CanvasRenderingContext2D, world: GameWorld, time: number): void {
  if (!world.shieldActive && world.shieldFlash <= 0) return;
  const y = WORLD_HEIGHT - 16;
  const x1 = ARENA_PADDING_X + 8;
  const x2 = WORLD_WIDTH - ARENA_PADDING_X - 8;
  const alpha = world.shieldActive ? 0.72 + Math.sin(time * 5) * 0.15 : world.shieldFlash;

  ctx.save();
  ctx.strokeStyle = `rgba(229, 198, 135, ${Math.min(1, alpha)})`;
  ctx.lineWidth = world.shieldActive ? 4 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 248, 224, ${Math.min(0.9, alpha * 0.7)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1 + 8, y);
  ctx.lineTo(x2 - 8, y);
  ctx.stroke();
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (let i = 0; i < world.shockwaves.length; i++) {
    const sw = world.shockwaves[i];
    if (!sw.active) continue;
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = alpha * 0.78;
    ctx.lineWidth = 2.5 + alpha * 3;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.shape === 'shard') {
      ctx.fillRect(-p.size * 0.65, -p.size * 0.4, p.size * 1.3, p.size * 0.8);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (let i = 0; i < world.popups.length; i++) {
    const pop = world.popups[i];
    if (!pop.active) continue;
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fontSize = Math.round(15 * pop.scale);
    ctx.font = `700 ${fontSize}px "JetBrains Mono", "Noto Sans TC", sans-serif`;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.9)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);

    if (pop.subtext) {
      ctx.font = '700 11px "Noto Sans TC", sans-serif';
      ctx.strokeText(pop.subtext, pop.x, pop.y - 16);
      ctx.fillStyle = '#F4C96B';
      ctx.fillText(pop.subtext, pop.x, pop.y - 16);
    }
    ctx.restore();
  }
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  nowSeconds: number
): void {
  ctx.save();

  if (world.shakeTrauma > 0.001) {
    const mag = world.shakeTrauma * world.shakeTrauma * 9;
    const ox = (Math.sin(nowSeconds * 73) * 0.7 + Math.cos(nowSeconds * 47) * 0.3) * mag;
    const oy = (Math.cos(nowSeconds * 67) * 0.7 + Math.sin(nowSeconds * 53) * 0.3) * mag;
    ctx.translate(ox, oy);
  }

  drawArenaBackground(ctx);
  drawShieldBarrier(ctx, world, nowSeconds);

  for (let i = 0; i < world.bricks.length; i++) {
    const brick = world.bricks[i];
    if (brick.hp > 0) {
      drawBrick(ctx, brick);
    }
  }

  drawPowerUps(ctx, world);
  drawPaddle(ctx, world);
  drawBalls(ctx, world);
  drawEffects(ctx, world);

  // Balanced title-mode scrim: keeps live bricks above & live paddle/ball below crisp while creating calm negative space behind the emblem
  if (world.mode === 'title') {
    const veil = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    veil.addColorStop(0, 'rgba(9, 14, 25, 0.14)');
    veil.addColorStop(0.42, 'rgba(9, 14, 25, 0.56)');
    veil.addColorStop(0.76, 'rgba(9, 14, 25, 0.68)');
    veil.addColorStop(1, 'rgba(9, 14, 25, 0.44)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  ctx.restore();
}
