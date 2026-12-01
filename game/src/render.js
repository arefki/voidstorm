// Every pixel the game shows. The background is a deep void with two nebula glows
// and a scrolling starfield; the field, the ship, the voidlings, the bolts, the shards
// and the HUD are all drawn here, in that order. The HUD is drawn on the canvas (not
// the DOM) so it is in every screenshot: score big at the top, lives as ship icons in
// a corner, the wave number, and the game over screen with the final score.

import { COLORS, FIELD, PLAYER, SCREENS } from './config.js';
import { drawBullets } from './bullets.js';
import { drawEnemies } from './enemies.js';
import { drawLifeIcon, drawPlayer } from './player.js';
import { drawParticles } from './particles.js';
import { drawShards } from './shards.js';

const FONT_BIG = 'bold 44px "Arial Black", Arial, sans-serif';
const FONT_MED = 'bold 24px "Arial Black", Arial, sans-serif';
const FONT_SMALL = 'bold 15px Arial, sans-serif';
const FONT_HUD = 'bold 30px "Arial Black", Arial, sans-serif';

function formatScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function drawBackground(ctx, world) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Two slow nebula glows, drifting with time so the void never sits still.
  const t = world.time;
  const nebula = (x, y, radius, color) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(5,1,15,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  nebula(240 + Math.sin(t * 0.11) * 60, 180, 420, 'rgba(80,20,140,0.55)');
  nebula(1060 + Math.cos(t * 0.09) * 60, 520, 460, 'rgba(10,90,110,0.5)');
  nebula(640, 90, 300, 'rgba(120,20,90,0.28)');
}

function drawBreachLine(ctx, world) {
  const pulse = 0.5 + 0.3 * Math.sin(world.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, FIELD.breachY);
  ctx.lineTo(FIELD.width, FIELD.breachY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.font = FONT_SMALL;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff8a80';
  ctx.fillText('DEFENSE LINE — DO NOT LET THEM CROSS', FIELD.width - 20, FIELD.breachY - 8);
  ctx.restore();
}

function drawHud(ctx, world) {
  const player = world.player;
  const mult = Math.min(5, 1 + Math.floor(world.streak / 8));
  ctx.save();
  // Top bar: a faint band so the score stays readable over any explosion.
  ctx.fillStyle = 'rgba(5,1,15,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Lives, top-left, as ship icons.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = FONT_SMALL;
  ctx.fillText('LIVES', 20, 26);
  for (let i = 0; i < Math.max(0, player.lives); i += 1) {
    drawLifeIcon(ctx, 76 + i * 26, 20, 1.15);
  }

  // Score, top-centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = FONT_HUD;
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#22e6ff';
  ctx.fillText(`SCORE ${formatScore(world.score)}`, FIELD.width / 2, 40);
  ctx.shadowBlur = 0;
  if (mult > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = FONT_MED;
    ctx.fillText(`x${mult} STREAK`, FIELD.width / 2 + 250, 38);
  }

  // Wave + hostiles, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = FONT_MED;
  ctx.fillText(`WAVE ${world.director.wave}`, FIELD.width - 20, 34);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = FONT_SMALL;
  ctx.fillText(`HOSTILES ${world.enemies.length}`, FIELD.width - 20, 56);

  // NOVA charge, bottom-left (clear of the defense line).
  const novaPct = player.nova / PLAYER.novaFull;
  ctx.textAlign = 'left';
  ctx.fillStyle = novaPct >= 1 ? COLORS.gold : COLORS.hudDim;
  ctx.font = FONT_SMALL;
  ctx.fillText(novaPct >= 1 ? 'NOVA READY — PRESS B' : 'NOVA', 20, FIELD.height - 58);
  ctx.fillStyle = 'rgba(232,251,255,0.18)';
  ctx.fillRect(20, FIELD.height - 50, 180, 10);
  ctx.fillStyle = novaPct >= 1 ? COLORS.gold : '#22e6ff';
  ctx.fillRect(20, FIELD.height - 50, 180 * novaPct, 10);

  // Best, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = FONT_SMALL;
  ctx.fillText(`BEST ${formatScore(world.best)}`, FIELD.width - 20, FIELD.height - 58);

  // Wave banner, centre.
  if (world.bannerTime > 0 && world.banner) {
    const alpha = Math.min(1, world.bannerTime * 2);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = world.banner === 'BREACH!' ? '#ff3b30' : COLORS.hud;
    ctx.font = FONT_BIG;
    ctx.shadowBlur = 20;
    ctx.shadowColor = world.banner === 'BREACH!' ? '#ff3b30' : '#22e6ff';
    ctx.fillText(world.banner, FIELD.width / 2, 200);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,1,15,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  // Logo: two-tone glow, the signature look of the game.
  ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
  ctx.shadowBlur = 34;
  ctx.shadowColor = '#ff2e88';
  ctx.fillStyle = '#ff2e88';
  ctx.fillText('VOID', FIELD.width / 2 - 130, 250);
  ctx.shadowColor = '#22e6ff';
  ctx.fillStyle = '#22e6ff';
  ctx.fillText('STORM', FIELD.width / 2 + 150, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('A NEON ARCADE SHOOTER — SHOOT THE VOIDLINGS, HOLD THE LINE', FIELD.width / 2, 300);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = FONT_MED;
  // A slow pulse, never invisible: a staged frame must never catch it off.
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 380);
  ctx.globalAlpha = 1;
  ctx.font = '17px Arial, sans-serif';
  ctx.fillStyle = '#c8ecf5';
  ctx.fillText('MOVE  ← → / A D  or MOUSE      FIRE  SPACE / CLICK      NOVA  B (when charged)', FIELD.width / 2, 450);
  ctx.fillText('GRAB SHARDS TO CHARGE NOVA  •  CLOSE KILLS PAY DOUBLE  •  P PAUSE  •  M MUTE', FIELD.width / 2, 482);
  if (world.best > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = FONT_MED;
    ctx.fillText(`BEST ${formatScore(world.best)}`, FIELD.width / 2, 540);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,0,5,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
  ctx.shadowBlur = 30;
  ctx.shadowColor = '#ff3b30';
  ctx.fillStyle = '#ff3b30';
  ctx.fillText('GAME OVER', FIELD.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`THE VOID TOOK THE LINE — ${world.deathReason}`, FIELD.width / 2, 300);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 52px "Arial Black", Arial, sans-serif';
  ctx.fillText(`FINAL SCORE ${formatScore(world.score)}`, FIELD.width / 2, 380);
  ctx.fillStyle = COLORS.hud;
  ctx.font = FONT_MED;
  ctx.fillText(`WAVE ${world.director.wave}    •    ${world.kills} VOIDLINGS DOWN`, FIELD.width / 2, 430);
  if (world.newBest) {
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('★ NEW BEST! ★', FIELD.width / 2, 480);
  } else {
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`BEST ${formatScore(world.best)}`, FIELD.width / 2, 480);
  }
  // A slow pulse, never invisible: a staged frame must never catch it off.
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.fillStyle = COLORS.hud;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 550);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,1,15,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = FONT_BIG;
  ctx.fillText('PAUSED', FIELD.width / 2, 360);
  ctx.font = FONT_MED;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('PRESS P TO RESUME', FIELD.width / 2, 410);
  ctx.restore();
}

/** Draw the whole world in one pass. `time` is the world clock, in seconds. */
export function drawWorld(ctx, world) {
  ctx.save();
  // Screen shake: a small random offset while the shake timer runs.
  if (world.particles.shake > 0.2) {
    const s = world.particles.shake;
    ctx.translate((world.rng() * 2 - 1) * s, (world.rng() * 2 - 1) * s);
  }
  drawBackground(ctx, world);
  drawParticles(ctx, world.particles, world.time);

  if (world.screen === SCREENS.title) {
    // The attract-mode drifters, dimmed so they never fight the logo.
    ctx.globalAlpha = 0.55;
    drawEnemies(ctx, world.titleDrifters, world.time);
    ctx.globalAlpha = 1;
    drawTitle(ctx, world);
  } else {
    drawBreachLine(ctx, world);
    drawShards(ctx, world.shards, world.time);
    drawEnemies(ctx, world.enemies, world.time);
    drawBullets(ctx, world.bullets);
    drawPlayer(ctx, world.player, world.time);
    drawHud(ctx, world);
    if (world.screen === SCREENS.over) drawGameOver(ctx, world);
    if (world.paused && world.screen === SCREENS.play) drawPaused(ctx, world);
  }

  // Damage flash over everything, fading fast.
  if (world.particles.flash > 0) {
    ctx.fillStyle = `rgba(255,60,50,${world.particles.flash * 0.45})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
