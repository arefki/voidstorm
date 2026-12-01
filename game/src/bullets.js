// Bullets, both ways. Player bolts fly straight up and glow white-magenta; enemy orbs
// drift down (or along an aimed vector) and glow red. Two tiny circle tests decide every
// hit in the game; the world asks these lists, never the other way round.

import { BULLET, FIELD } from './config.js';

export function createBullets() {
  return { player: [], enemy: [] };
}

export function firePlayerBullet(bullets, x, y, speed) {
  bullets.player.push({ x, y, vx: 0, vy: -speed, radius: BULLET.playerRadius });
}

export function fireEnemyBullet(bullets, x, y, vx, vy) {
  bullets.enemy.push({ x, y, vx, vy, radius: BULLET.enemyRadius });
}

export function updateBullets(bullets, dt) {
  for (const b of bullets.player) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  bullets.player = bullets.player.filter((b) => b.y > -12 && b.x > -12 && b.x < FIELD.width + 12);
  for (const b of bullets.enemy) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  bullets.enemy = bullets.enemy.filter((b) => b.y < FIELD.height + 12 && b.x > -12 && b.x < FIELD.width + 12);
}

/** Squared distance between two circles' centres, for the hit tests. */
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}

export function drawBullets(ctx, bullets) {
  ctx.save();
  ctx.shadowBlur = 12;
  for (const b of bullets.player) {
    ctx.shadowColor = '#ff5ce1';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 2, b.y - 10, 4, 20);
    ctx.fillStyle = '#ff5ce1';
    ctx.fillRect(b.x - 1, b.y - 14, 2, 28);
  }
  for (const b of bullets.enemy) {
    ctx.shadowColor = '#ff3b30';
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd2cd';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
