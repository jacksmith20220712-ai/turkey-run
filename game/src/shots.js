// The screenshot scenes behind ?shot=title|farm|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (jump what is coming, flap when still over it, hide when
// the farmer is close and a haystack is underfoot), so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { FIELD, TURKEY, STEP, GOAL_METRES } from './config.js';
import {
  makeWorld,
  resetWorld,
  stepWorld,
  scoreOf,
  potBob,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_OVER,
} from './world.js';

const SAMPLE = STEP;
const JUMP_AHEAD_SECONDS = 0.5;

/** Is there something jumpable whose front edge is within jump range? */
function threatAhead(state, horizonPx) {
  const front = state.turkey.x + TURKEY.width;
  let nearest = Infinity;
  let kind = null;
  for (const o of state.obstacles) {
    if (o.state === 'gone') continue;
    if (o.kind === 'pot') {
      const bob = potBob(o, state.time);
      if (Math.abs(bob.angle) > 0.45) continue;
      const d = o.x - front;
      if (d > -20 && d < horizonPx && d < nearest) {
        nearest = d;
        kind = 'pot';
      }
      continue;
    }
    if (o.kind === 'dropknife' && o.state !== 'stuck') {
      const d = o.x - front;
      if (d > -20 && d < horizonPx && d < nearest) {
        nearest = d;
        kind = 'dropknife';
      }
      continue;
    }
    const d = o.x - front;
    if (d > -20 && d < horizonPx && d < nearest) {
      nearest = d;
      kind = o.kind;
    }
  }
  for (const k of state.thrown) {
    const d = k.x - front;
    if (d > -20 && d < horizonPx && d < nearest) {
      nearest = d;
      kind = 'thrown';
    }
  }
  return nearest === Infinity ? null : { distance: nearest, kind };
}

/** Is the turkey falling over a solid obstacle it should flap over — a wide one no single jump clears, or one with another tight behind it? */
function stillOver(state) {
  const t = state.turkey;
  if (t.grounded || !t.canFlap || t.vy <= 0) return false;
  const front = t.x + TURKEY.width;
  for (const o of state.obstacles) {
    if (o.state === 'gone') continue;
    if (o.kind === 'mud' || o.kind === 'gravy' || o.kind === 'pot' || o.kind === 'dropknife') continue;
    if (front > o.x - 10 && t.x < o.x + o.width) {
      if (o.width >= 120) return true;
      const back = o.x + o.width;
      for (const o2 of state.obstacles) {
        if (o2 === o || o2.state === 'gone') continue;
        if (o2.kind === 'mud' || o2.kind === 'gravy' || o2.kind === 'pot' || o2.kind === 'dropknife') continue;
        if (o2.x >= back - 20 && o2.x < back + 100) return true;
      }
    }
  }
  return false;
}

/** One step of autopilot: the input the pilot would press this step. */
export function autopilot(state) {
  const t = state.turkey;
  const horizon = state.speed * JUMP_AHEAD_SECONDS;
  const threat = threatAhead(state, horizon);
  let jump = false;
  let hide = false;
  if (threat !== null && t.grounded && !t.hidden) jump = true;
  if (stillOver(state)) jump = true;
  if (!t.hidden && t.hideCooldown <= 0 && state.farmer.gap < 110 && t.grounded) {
    const cover = state.covers.find(
      (c) => !c.used && t.x + TURKEY.width > c.x && t.x < c.x + c.width,
    );
    if (cover) hide = true;
  }
  return { jump, hide };
}

/** Run the pilot for up to `seconds`, stopping early on `stop(state)`. */
function runPilot(world, seconds, stop) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.over !== null) break;
    if (stop && stop(world.state)) break;
    stepWorld(world, SAMPLE, autopilot(world.state));
  }
}

/**
 * Set `world` to the named scene (title, farm, kitchen or end) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'farm') {
    world.state.seed = 7;
    resetWorld(world);
    // Stop mid-jump over something, so the cover shows the game in motion.
    runPilot(world, 16, (s) => {
      if (s.time < 5 || s.turkey.grounded) return false;
      return s.obstacles.some(
        (o) => o.x > TURKEY.x && o.x < TURKEY.x + 220 && o.kind !== 'mud' && o.kind !== 'gravy',
      );
    });
    // Let the jump develop a few steps, so the turkey is visibly airborne.
    runPilot(world, 6 * STEP);
    return { screen: SCREEN_PLAY, best: scoreOf(world.state) };
  }
  if (name === 'kitchen') {
    for (const seed of [21, 42, 63, 84]) {
      world.state.seed = seed;
      resetWorld(world);
      // Stop mid-jump over the oven (or a stuck knife), in the kitchen.
      runPilot(world, 85, (s) => {
        if (s.metres < 660 || s.turkey.grounded) return false;
        return s.obstacles.some(
          (o) =>
            (o.kind === 'oven' && o.x > TURKEY.x && o.x < TURKEY.x + 380) ||
            (o.kind === 'dropknife' && o.state === 'stuck' && o.x > TURKEY.x && o.x < TURKEY.x + 320),
        );
      });
      if (world.state.over === null && world.state.metres >= 660) {
        // Let the jump develop, so the turkey is visibly airborne over the oven.
        runPilot(world, 14 * STEP);
        return { screen: SCREEN_PLAY, best: scoreOf(world.state) };
      }
    }
    world.state.seed = 21;
    resetWorld(world);
    runPilot(world, 85, (s) => s.metres >= 665);
    return { screen: SCREEN_PLAY, best: scoreOf(world.state) };
  }
  if (name === 'end') {
    for (const seed of [33, 55, 77, 99]) {
      world.state.seed = seed;
      resetWorld(world);
      runPilot(world, 130);
      if (world.state.over === 'escaped') {
        return { screen: SCREEN_OVER, best: scoreOf(world.state) };
      }
    }
    world.state.seed = 33;
    resetWorld(world);
    runPilot(world, 130);
    return { screen: SCREEN_OVER, best: scoreOf(world.state) };
  }
  world.state.seed = 7;
  resetWorld(world);
  return { screen: SCREEN_TITLE, best: 0 };
}

export { FIELD };
