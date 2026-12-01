// VOIDSTORM bootstrap. One canvas, one loop: read the input, step the world, draw it.
// With ?shot=start|play|nova|end the page instead stages that scene from the seed and
// draws the single frame it reached — that is how the entry's screenshots are taken.
// With ?seed=N the same run replays the same way.

import { FIELD } from './config.js';
import { createInput } from './input.js';
import { createWorld, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

function announce(world) {
  if (!status) return;
  const text =
    world.screen === 'title'
      ? 'VOIDSTORM title screen. Press Enter to launch.'
      : world.screen === 'over'
        ? `Game over. Final score ${world.score}. Press R to fly again.`
        : `Score ${world.score}. Wave ${world.director.wave}. Lives ${world.player.lives}.`;
  if (status.textContent !== text) status.textContent = text;
}

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shot = params.get('shot');
const shotSeconds = Number.parseFloat(params.get('t') ?? '') || null;
const world = createWorld(seed);

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shot) {
  // A staged screenshot: play the real rules forward, draw the frame, hold it.
  const staged = stageShot(shot, world, shotSeconds);
  drawWorld(ctx, world);
  announce(world);
  document.title = `VOIDSTORM — ${shot} (seed ${seed})`;
} else {
  const input = createInput(canvas);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    stepWorld(world, input, dt);
    drawWorld(ctx, world);
    announce(world);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
