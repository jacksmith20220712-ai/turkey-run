// The game loop and screen state machine: title -> play -> caught/escaped,
// with pause, restart, best-score memory and the ?shot= scenes the maker
// uses for screenshots. The loop runs the simulation on a fixed step so the
// game plays the same at any display rate.

import { FIELD, STEP, BEST_KEY } from './config.js';
import {
  makeWorld,
  resetWorld,
  stepWorld,
  scoreOf,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_OVER,
  EVENT_HIT,
  EVENT_PICKUP,
  EVENT_STAGE,
  EVENT_OVER,
  EVENT_ESCAPED,
} from './world.js';
import { drawFrame } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const liveSeed = (Date.now() % 2147483647) >>> 0;

const world = makeWorld(liveSeed);
const audio = makeAudio();
let screen = SCREEN_TITLE;
let paused = false;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}

function saveBest() {
  const score = scoreOf(world.state);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // storage unavailable: the best score just lives for this visit
    }
  }
}

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function startRun() {
  world.state.seed = (Date.now() % 2147483647) >>> 0;
  resetWorld(world);
  screen = SCREEN_PLAY;
  paused = false;
  audio.click();
  announce('Running! Jump the fences and the oven, hide in the haystacks.');
}

function endRun() {
  saveBest();
  screen = SCREEN_OVER;
  const escaped = world.state.over === 'escaped';
  if (escaped) {
    audio.escaped();
    announce(`Escaped! Score ${scoreOf(world.state)}. Press R to run again.`);
  } else {
    audio.caught();
    announce(`Caught! Score ${scoreOf(world.state)}. Press R to run again.`);
  }
}

const input = makeInput(canvas, {
  onFirstGesture() {
    audio.unlock();
  },
});

function handleActions(actions) {
  for (const action of actions) {
    if (action.type === 'mute') {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      continue;
    }
    if (screen === SCREEN_TITLE) {
      if (action.type === 'jump' || action.type === 'tap' || action.type === 'confirm') startRun();
      continue;
    }
    if (screen === SCREEN_OVER) {
      if (action.type === 'restart' || action.type === 'tap' || action.type === 'confirm' || action.type === 'jump') {
        startRun();
      }
      continue;
    }
    // playing
    if (action.type === 'pause') {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Running!');
    } else if (action.type === 'restart') {
      startRun();
    } else if (action.type === 'tap') {
      queueJump = true;
    } else if (action.type === 'jump') {
      queueJump = true;
    } else if (action.type === 'hide') {
      queueHide = true;
    }
  }
}

let queueJump = false;
let queueHide = false;
let accumulator = 0;
let lastTime = 0;
let shotReady = false;

function frame(now) {
  const delta = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  handleActions(input.drain());
  if (screen === SCREEN_PLAY && !paused) {
    accumulator += delta;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const result = stepWorld(world, STEP, { jump: queueJump, hide: queueHide });
      queueJump = false;
      queueHide = false;
      if (result.pickup === 'corn') audio.corn();
      else if (result.pickup === 'pie') audio.pie();
      else if (result.pickup === 'feather') audio.feather();
      else if (result.pickup === 'hide') audio.hide();
      if (result.events & EVENT_HIT) audio.stumble();
      if (result.events & EVENT_STAGE) audio.stage();
      if (result.events & EVENT_OVER) {
        endRun();
        break;
      }
    }
  } else {
    // On the title screen the world idles so the backdrop lives: clouds
    // drift and the turkey waits. Stepping with no input keeps it honest.
    if (screen === SCREEN_TITLE) {
      accumulator += delta;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        stepWorld(world, STEP, { jump: false, hide: false });
        // a fresh title world has nothing to dodge; keep it that way
        world.state.obstacles.length = 0;
        world.state.pickups.length = 0;
      }
    }
    queueJump = false;
    queueHide = false;
  }
  drawFrame(ctx, { width: canvas.width, height: canvas.height }, world.state, screen, best, paused);
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
    document.title = `shot:${shotName || 'live'}:${screen}`;
  }
  requestAnimationFrame(frame);
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(240, Math.floor(rect.height));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

window.addEventListener('resize', resize);
resize();

// Screenshot mode: stage one fixed scene, draw it once, and stop the loop
// from advancing it further (the frame is what the maker captures).
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  resize();
  drawFrame(ctx, { width: canvas.width, height: canvas.height }, world.state, screen, best, false);
  window.__shotReady = true;
  document.title = `shot:${shotName}:${screen}`;
} else {
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
}
