// Juice: the starfield, explosion sparks, shockwave rings and floating score popups.
// Everything here is cosmetic — it never changes the score, the lives or the waves —
// but it is what makes a kill feel like a kill and a screenshot look alive.

import { FIELD } from './config.js';
import { range } from './random.js';

export function createParticles(rng) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      size: range(rng, 0.6, 2.2),
      speed: range(rng, 12, 60),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  return { stars, sparks: [], rings: [], popups: [], flash: 0, shake: 0 };
}

export function burst(particles, rng, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.4;
    const power = speed * (0.4 + rng() * 0.8);
    particles.sparks.push({
      x, y,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power,
      life: 0.5 + rng() * 0.4,
      age: 0,
      size: 1.5 + rng() * 2.5,
      color,
    });
  }
}

export function ring(particles, x, y, color, maxRadius = 260) {
  particles.rings.push({ x, y, radius: 8, maxRadius, age: 0, life: 0.6, color });
}

export function popup(particles, x, y, text, color = '#e8fbff') {
  particles.popups.push({ x, y, text, color, age: 0, life: 1.0 });
}

export function addFlash(particles, strength = 0.35) {
  particles.flash = Math.min(0.8, particles.flash + strength);
}

export function addShake(particles, strength = 8) {
  particles.shake = Math.min(18, particles.shake + strength);
}

export function updateParticles(particles, rng, dt, time) {
  for (const star of particles.stars) {
    star.y += star.speed * dt;
    if (star.y > FIELD.height) {
      star.y = -2;
      star.x = rng() * FIELD.width;
    }
    star.twinkle += dt * 2;
  }
  for (const spark of particles.sparks) {
    spark.age += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.98;
    spark.vy *= 0.98;
  }
  particles.sparks = particles.sparks.filter((s) => s.age < s.life);
  for (const r of particles.rings) {
    r.age += dt;
    r.radius = 8 + (r.maxRadius - 8) * (r.age / r.life);
  }
  particles.rings = particles.rings.filter((r) => r.age < r.life);
  for (const p of particles.popups) {
    p.age += dt;
    p.y -= 42 * dt;
  }
  particles.popups = particles.popups.filter((p) => p.age < p.life);
  particles.flash = Math.max(0, particles.flash - dt * 1.8);
  particles.shake = Math.max(0, particles.shake - dt * 26);
}

export function drawParticles(ctx, particles, time) {
  // Starfield with a slow twinkle, drawn under everything.
  for (const star of particles.stars) {
    const alpha = 0.35 + 0.3 * Math.sin(star.twinkle + time);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = '#bfe9ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  for (const spark of particles.sparks) {
    const left = 1 - spark.age / spark.life;
    ctx.globalAlpha = left;
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  for (const r of particles.rings) {
    const left = 1 - r.age / r.life;
    ctx.globalAlpha = left * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const p of particles.popups) {
    const left = 1 - p.age / p.life;
    ctx.globalAlpha = left;
    ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}
