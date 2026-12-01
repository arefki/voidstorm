// The screenshot scenes behind ?shot=start|play|nova|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a real game looks like and the same seed always
// gives the same frame. Nothing here edits the render: the game draws exactly what
// the simulation reached, score, lives, wave and all.

import { FIELD } from './config.js';
import { SCREENS } from './config.js';
import { startGame, stepWorld } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const NOVA_SECONDS = 42;
const END_LIMIT_SECONDS = 600;

/** A minimal input the autopilot drives: held keys, nothing else. */
export function pilotInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    mousePressed: false,
    usingMouse: false,
  };
}

/**
 * The pilot's memory: a dodge, once started, is held for a beat so the ship does
 * not swerve back into the orb it just dodged.
 */
export function pilotMemory() {
  return { dodgeUntil: 0, dodgeDir: 0 };
}

/**
 * Steer one step: dodge first (aimed orbs, diving darters, an imminent ram), else
 * hunt the voidling with the least slack — the one that will breach soonest after
 * the ship could still kill it — always firing, and spend a full NOVA when the
 * field is crowded. `time` is the world clock, in seconds.
 */
export function autopilotKeys(world, memory, time) {
  const keys = new Set(['Space']);
  const player = world.player;
  if (!player.alive) return keys;

  // Hold a dodge once started: swerving back is how pilots die.
  if (time < memory.dodgeUntil) {
    if (memory.dodgeDir < 0) keys.add('ArrowLeft');
    else if (memory.dodgeDir > 0) keys.add('ArrowRight');
    return keys;
  }

  // Threats, nearest first: an aimed orb close above, a darter mid-dive, or a
  // voidling about to ram the ship. The dodge is away from it, held briefly.
  let threatX = null;
  for (const bullet of world.bullets.enemy) {
    const dy = player.y - bullet.y;
    if (dy > 0 && dy < 380 && Math.abs(bullet.x - player.x) < 90) {
      threatX = bullet.x;
      break;
    }
  }
  if (threatX === null) {
    for (const enemy of world.enemies) {
      const dy = player.y - enemy.y;
      const diving = enemy.kind === 'darter' && enemy.state === 'dive' && dy > 0 && dy < 320 && Math.abs(enemy.x - player.x) < 110;
      const ramming = dy > 0 && dy < 120 && Math.abs(enemy.x - player.x) < 45;
      if (diving || ramming) {
        threatX = enemy.x;
        break;
      }
    }
  }
  if (threatX !== null) {
    memory.dodgeDir = threatX < player.x ? 1 : -1;
    memory.dodgeUntil = time + 0.22;
    if (memory.dodgeDir < 0) keys.add('ArrowLeft');
    else keys.add('ArrowRight');
    return keys;
  }

  // Hunt: the voidling with the least slack — time until it breaches minus time
  // until the ship could kill it. A kill before it passes the ship is worth more
  // than any other, because below the ship nothing can touch it and it will breach.
  let targetX = null;
  let leastSlack = Infinity;
  for (const enemy of world.enemies) {
    if (enemy.y < -20 || enemy.y > player.y - 30) continue;
    const travel = Math.abs(enemy.x - player.x) / 500;
    const flight = (player.y - enemy.y) / 780;
    const fallSpeed = Math.max(40, enemy.vy);
    const timeToBreach = (FIELD.breachY - enemy.y) / fallSpeed;
    const slack = timeToBreach - (travel + flight);
    if (slack < leastSlack) {
      leastSlack = slack;
      targetX = enemy.x;
    }
  }
  // A shard drifting close by is worth a detour.
  for (const shard of world.shards) {
    if (shard.y > player.y - 260 && Math.abs(shard.x - player.x) < 170) {
      targetX = shard.x;
      break;
    }
  }
  if (targetX === null) targetX = FIELD.width / 2;
  if (targetX > player.x + 8) keys.add('ArrowRight');
  else if (targetX < player.x - 8) keys.add('ArrowLeft');
  return keys;
}

/** The end scene's pilot: no fire, a slow random drift — a hurried player, caught out. */
export function recklessKeys(world, rng) {
  const keys = new Set();
  const roll = rng();
  if (roll < 0.3) keys.add('ArrowLeft');
  else if (roll < 0.6) keys.add('ArrowRight');
  return keys;
}

/**
 * Set `world` to the named scene and return the screen to draw. Any other name is
 * the title scene. The world is always reset from the seed first, so every scene
 * starts from the same fresh game. `seconds` overrides how long the play/nova
 * scenes run before the frame is taken.
 */
export function stageShot(name, world, seconds = null) {
  const input = pilotInput();
  if (name !== 'play' && name !== 'nova' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, input, STEP);
    }
    return { screen: SCREENS.title };
  }

  startGame(world);
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      input.keys = recklessKeys(world, world.rng);
      stepWorld(world, input, STEP);
      if (world.screen === SCREENS.over) break;
    }
    return { screen: world.screen };
  }

  const runSeconds = seconds ?? (name === 'nova' ? NOVA_SECONDS : PLAY_SECONDS);
  const memory = pilotMemory();
  for (let i = 0; i < runSeconds / STEP; i += 1) {
    // Spend a full NOVA when the field is crowded: it is the pilot's panic button.
    if (world.player.nova >= 100 && world.enemies.length >= 6) {
      input.pressed.add('KeyB');
    }
    input.keys = autopilotKeys(world, memory, world.time);
    stepWorld(world, input, STEP);
    if (world.screen === SCREENS.over) break;
  }
  if (name === 'nova' && world.screen === SCREENS.play) {
    // Fire the NOVA at the busiest moment, then catch the ring mid-bloom.
    world.player.nova = 100;
    input.pressed.add('KeyB');
    input.keys = new Set(['Space']);
    stepWorld(world, input, STEP);
    for (let i = 0; i < Math.round(0.35 / STEP); i += 1) {
      input.keys = autopilotKeys(world, memory, world.time);
      stepWorld(world, input, STEP);
    }
  }
  return { screen: world.screen };
}
