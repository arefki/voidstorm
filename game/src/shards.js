// Shards: the glowing diamonds enemies drop. They drift down with a sway, the ship
// collects them on touch, and each one pays points and feeds the NOVA charge. A shard
// near the ship is pulled in a little — collecting should feel generous, never fussy.
// Shards that fall past the field are gone; nothing is lost but the points.

import { FIELD, SHARD } from './config.js';
import { chance, range } from './random.js';

export function createShards() {
  return [];
}

export function maybeDropShard(shards, rng, x, y, guaranteed = false) {
  if (!guaranteed && !chance(rng, SHARD.dropChance)) return;
  shards.push({
    x,
    y,
    radius: SHARD.radius,
    vy: SHARD.fallSpeed,
    phase: range(rng, 0, Math.PI * 2),
    age: 0,
  });
}

export function dropShards(shards, rng, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    shards.push({
      x: x + range(rng, -18, 18),
      y: y + range(rng, -10, 10),
      radius: SHARD.radius,
      vy: SHARD.fallSpeed,
      phase: range(rng, 0, Math.PI * 2),
      age: 0,
    });
  }
}

export function updateShards(shards, player, dt) {
  for (const shard of shards) {
    shard.age += dt;
    shard.y += shard.vy * dt;
    shard.x += Math.sin(shard.age * 3 + shard.phase) * 26 * dt;
    // A gentle magnet: close shards drift toward the ship.
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const dist = Math.hypot(dx, dy);
    if (player.alive && dist < 110 && dist > 1) {
      shard.x += (dx / dist) * 190 * dt;
      shard.y += (dy / dist) * 190 * dt;
    }
  }
  return shards.filter((s) => s.y < FIELD.height + 20);
}

export function drawShards(ctx, shards, time) {
  ctx.save();
  ctx.shadowBlur = 14;
  for (const shard of shards) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 6 + shard.phase);
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(Math.PI / 4 + Math.sin(time * 2 + shard.phase) * 0.2);
    ctx.globalAlpha = pulse;
    ctx.shadowColor = '#ffe93c';
    ctx.fillStyle = '#ffe93c';
    const r = shard.radius;
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6);
    ctx.restore();
  }
  ctx.restore();
}
