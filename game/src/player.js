// The player ship: a cyan dart that answers in the same frame. Arrows or WASD move it,
// the mouse steers it when the mouse moves, Space or the mouse button fires, B spends a
// full NOVA. The ship never leaves the field and never flies above its ceiling line.

import { FIELD, PLAYER } from './config.js';
import { keyDown } from './input.js';
import { firePlayerBullet } from './bullets.js';

export function createPlayer() {
  return {
    x: PLAYER.x,
    y: PLAYER.y,
    radius: PLAYER.radius,
    lives: PLAYER.lives,
    fireTimer: 0,
    invulnerable: 0,
    nova: 0,
    tilt: 0,
    alive: true,
  };
}

export function resetPlayer(player) {
  player.x = PLAYER.x;
  player.y = PLAYER.y;
  player.lives = PLAYER.lives;
  player.fireTimer = 0;
  player.invulnerable = 0;
  player.nova = 0;
  player.tilt = 0;
  player.alive = true;
}

/**
 * Move + fire the ship for one step. Returns 'nova' when the player spent a full
 * charge, 'fire' when a bolt left the ship, otherwise null. Movement is instant:
 * no acceleration, no lag — the ship is exactly where the hand put it.
 */
export function updatePlayer(player, input, bullets, audio, playShoot, dt) {
  if (!player.alive) return null;
  let moveX = 0;
  if (keyDown(input, 'ArrowLeft', 'KeyA')) moveX -= 1;
  if (keyDown(input, 'ArrowRight', 'KeyD')) moveX += 1;
  let moveY = 0;
  if (keyDown(input, 'ArrowUp', 'KeyW')) moveY -= 1;
  if (keyDown(input, 'ArrowDown', 'KeyS')) moveY += 1;

  const beforeX = player.x;
  if (moveX !== 0 || moveY !== 0) {
    player.x += moveX * PLAYER.speed * dt;
    player.y += moveY * PLAYER.speed * dt * 0.7;
    input.usingMouse = false;
  } else if (input.usingMouse && input.mouseX !== null) {
    // The mouse steers: glide toward it fast enough to feel instant.
    const target = input.mouseX;
    const diff = target - player.x;
    player.x += diff * Math.min(1, dt * 18);
    if (Math.abs(diff) < 1) player.x = target;
  }
  player.x = Math.max(20, Math.min(FIELD.width - 20, player.x));
  player.y = Math.max(FIELD.playerCeilingY, Math.min(FIELD.breachY - 60, player.y));
  player.tilt = Math.max(-0.35, Math.min(0.35, (player.x - beforeX) * 0.02));

  if (player.invulnerable > 0) player.invulnerable -= dt;

  player.fireTimer -= dt;
  const firing = keyDown(input, 'Space') || input.mouseDown;
  if (firing && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    firePlayerBullet(bullets, player.x, player.y - 18, PLAYER.bulletSpeed);
    playShoot(audio);
    return 'fire';
  }
  return null;
}

/** Spend a full NOVA charge. Returns true only when the charge was full. */
export function spendNova(player) {
  if (player.nova < PLAYER.novaFull) return false;
  player.nova = 0;
  return true;
}

export function drawPlayer(ctx, player, time) {
  if (!player.alive) return;
  // Blink while invulnerable so the player always knows why the next hit can't land.
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);
  ctx.shadowBlur = 18;
  ctx.shadowColor = '#22e6ff';
  ctx.fillStyle = '#22e6ff';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 14);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  // Engine flame, flickering with time.
  const flame = 10 + Math.sin(time * 40) * 3;
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The little ship icon the HUD draws for each remaining life. */
export function drawLifeIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#22e6ff';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
