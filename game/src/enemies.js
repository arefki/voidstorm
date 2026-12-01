// The voidlings. Five kinds, each with its own shape, colour, speed and habit:
// drifters weave down in a sine, darters pause then dive at the ship, splitters break
// into mites when they pop, weavers zigzag and shoot back, mites are small and fast.
// An enemy is a plain object; the world owns the list and asks this file to move them.

import { ENEMY_TYPES, FIELD } from './config.js';
import { intRange, pick, range } from './random.js';

let nextId = 1;

export function createEnemies() {
  return [];
}

export function spawnEnemy(enemies, rng, kind, x, y, wave) {
  const type = ENEMY_TYPES[kind];
  const speedScale = 1 + 0.07 * (wave - 1);
  enemies.push({
    id: nextId,
    kind,
    x,
    y,
    vx: 0,
    vy: type.speed * speedScale,
    radius: type.radius,
    hp: type.hp,
    score: type.score,
    color: type.color,
    glow: type.glow,
    shape: type.shape,
    age: 0,
    phase: range(rng, 0, Math.PI * 2),
    baseX: x,
    cruise: type.speed * speedScale,
    state: 'enter',
    stateTime: 0,
    shotTimer: range(rng, 1.2, 2.4),
    wobble: range(rng, 24, 60),
  });
  nextId += 1;
}

/** A formation of one kind, laid out across the top of the field. */
export function spawnFormation(enemies, rng, wave) {
  const kind = pick(rng, formationKinds(wave));
  const count = kind === 'mite' ? 6 : intRange(rng, 3, 5);
  const pattern = pick(rng, ['line', 'vee', 'arc']);
  const centre = range(rng, 260, FIELD.width - 260);
  for (let i = 0; i < count; i += 1) {
    let x = centre;
    let y = -30 - i * 46;
    if (pattern === 'line') {
      x = centre + (i - (count - 1) / 2) * 84;
      y = -30;
    } else if (pattern === 'vee') {
      x = centre + (i - (count - 1) / 2) * 78;
      y = -30 - Math.abs(i - (count - 1) / 2) * 44;
    } else {
      x = centre + (i - (count - 1) / 2) * 90;
      y = -30 - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 70;
    }
    x = Math.max(40, Math.min(FIELD.width - 40, x));
    spawnEnemy(enemies, rng, kind, x, y, wave);
  }
}

function formationKinds(wave) {
  const kinds = ['drifter', 'drifter', 'darter'];
  if (wave >= 2) kinds.push('splitter', 'weaver');
  if (wave >= 3) kinds.push('darter', 'weaver');
  if (wave >= 4) kinds.push('splitter');
  return kinds;
}

/**
 * Move every enemy one step. Returns the list of enemy bullets they fired this step
 * (as {x, y, vx, vy} so the world can put them in the bullet list) — weavers shoot
 * aimed orbs, and only once they are on screen and the wave allows it.
 */
export function updateEnemies(enemies, rng, player, wave, dt, time) {
  const fired = [];
  for (const enemy of enemies) {
    enemy.age += dt;
    enemy.stateTime += dt;
    const type = ENEMY_TYPES[enemy.kind];
    if (enemy.kind === 'drifter' || enemy.kind === 'mite') {
      enemy.x = enemy.baseX + Math.sin(enemy.age * 1.6 + enemy.phase) * enemy.wobble;
      enemy.y += enemy.vy * dt;
    } else if (enemy.kind === 'darter') {
      if (enemy.state === 'enter') {
        enemy.y += enemy.vy * dt;
        if (enemy.y > 90) {
          enemy.state = 'aim';
          enemy.stateTime = 0;
        }
      } else if (enemy.state === 'aim') {
        enemy.y += enemy.vy * 0.25 * dt;
        if (enemy.stateTime > 0.7) {
          enemy.state = 'dive';
          enemy.stateTime = 0;
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          enemy.vx = (dx / len) * enemy.vy * 2.2;
          enemy.vy = (dy / len) * enemy.vy * 2.2;
        }
      } else if (enemy.state === 'dive') {
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
        // A dive that misses the ship pulls up and climbs back for another pass:
        // dodging a darter is a dodge, not a breach — only drifters, splitters,
        // weavers and mites can cross the line.
        if (enemy.y > player.y + 40) {
          enemy.state = 'climb';
          enemy.vx = -enemy.vx * 0.3;
          enemy.vy = -enemy.cruise * 1.4;
        }
      } else if (enemy.state === 'climb') {
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
        if (enemy.y < -40) {
          enemy.y = -40;
          enemy.x = range(rng, 60, FIELD.width - 60);
          enemy.baseX = enemy.x;
          enemy.vx = 0;
          enemy.vy = enemy.cruise;
          enemy.state = 'enter';
          enemy.stateTime = 0;
        }
      }
    } else if (enemy.kind === 'splitter') {
      enemy.x = enemy.baseX + Math.sin(enemy.age * 1.1 + enemy.phase) * (enemy.wobble * 0.7);
      enemy.y += enemy.vy * dt;
      enemy.vx = Math.cos(enemy.age * 1.1 + enemy.phase) * enemy.wobble * 0.7;
    } else if (enemy.kind === 'weaver') {
      enemy.x = enemy.baseX + Math.sin(enemy.age * 2.2 + enemy.phase) * 110;
      enemy.y += enemy.vy * 0.8 * dt;
      enemy.shotTimer -= dt;
      if (enemy.shotTimer <= 0 && enemy.y > 40 && enemy.y < player.y - 60) {
        enemy.shotTimer = Math.max(1.6, 2.8 - 0.12 * wave) * range(rng, 0.9, 1.2);
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        fired.push({ x: enemy.x, y: enemy.y + 14, vx: (dx / len) * 265, vy: (dy / len) * 265 });
      }
    }
    enemy.x = Math.max(20, Math.min(FIELD.width - 20, enemy.x));
  }
  return fired;
}

/** Remove the dead (hp <= 0) and the flown-past (below the field); returns the removed. */
export function sweepEnemies(enemies) {
  const removed = [];
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    if (enemies[i].hp <= 0 || enemies[i].y > FIELD.height + 60) {
      removed.push(enemies.splice(i, 1)[0]);
    }
  }
  return removed;
}

export function drawEnemies(ctx, enemies, time) {
  ctx.save();
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.shadowBlur = 16;
    ctx.shadowColor = enemy.glow;
    ctx.fillStyle = enemy.color;
    ctx.strokeStyle = enemy.glow;
    ctx.lineWidth = 2;
    const r = enemy.radius;
    const wobble = Math.sin(time * 3 + enemy.phase) * 0.08;
    ctx.rotate(wobble);
    ctx.beginPath();
    if (enemy.shape === 'triangle') {
      ctx.moveTo(0, r);
      ctx.lineTo(r * 0.9, -r * 0.7);
      ctx.lineTo(-r * 0.9, -r * 0.7);
    } else if (enemy.shape === 'diamond') {
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
    } else if (enemy.shape === 'hexagon') {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else {
      ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // A bright core so every kind reads at a glance, even shrunk.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    // Splitters and weavers show their extra hit point as a second ring.
    if (enemy.hp >= 2) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Split a splitter into two mites at its position. */
export function splitEnemy(enemies, rng, enemy, wave) {
  for (const dx of [-26, 26]) {
    spawnEnemy(enemies, rng, 'mite', enemy.x + dx, enemy.y, wave);
    const mite = enemies[enemies.length - 1];
    mite.baseX = enemy.x + dx;
  }
}
