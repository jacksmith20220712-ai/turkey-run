// The simulation: a turkey runs right across a scrolling farmyard, barn and
// kitchen while the farmer chases from behind. Pure logic, no drawing and no
// DOM: the same step runs in the browser and in a headless check. Everything
// random comes from one seeded generator, so a fixed seed replays exactly.

import {
  FIELD,
  STEP,
  PX_PER_METRE,
  GOAL_METRES,
  TURKEY,
  LIVES,
  FARMER,
  RUN,
  STAGES,
  SPAWN,
  POINTS,
} from './config.js';
import { makeRandom, intBetween, floatBetween, pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_STAGE = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_MUD = 'mud';
export const KIND_CRATE = 'crate';
export const KIND_PITCHFORK = 'pitchfork';
export const KIND_POT = 'pot';
export const KIND_OVEN = 'oven';
export const KIND_GRAVY = 'gravy';
export const KIND_ROLLINGPIN = 'rollingpin';
export const KIND_DROP_KNIFE = 'dropknife';

const TAUNTS = [
  'Come back here!',
  'That turkey is MINE!',
  'Thanksgiving needs you!',
  'Get back in the pen!',
  'No more running!',
];

const SOLID_KINDS = new Set([
  KIND_FENCE,
  KIND_HAYBALE,
  KIND_CRATE,
  KIND_PITCHFORK,
  KIND_OVEN,
  KIND_ROLLINGPIN,
]);

/** Height of each solid obstacle, in pixels. */
const HEIGHTS = {
  [KIND_FENCE]: 58,
  [KIND_HAYBALE]: 62,
  [KIND_CRATE]: 56,
  [KIND_PITCHFORK]: 34,
  [KIND_OVEN]: 118,
  [KIND_ROLLINGPIN]: 26,
};

/** Width of each solid obstacle, in pixels. */
const WIDTHS = {
  [KIND_FENCE]: 34,
  [KIND_HAYBALE]: 78,
  [KIND_CRATE]: 64,
  [KIND_PITCHFORK]: 88,
  [KIND_OVEN]: 150,
  [KIND_ROLLINGPIN]: 72,
  [KIND_MUD]: 130,
  [KIND_GRAVY]: 130,
};

export function stageIndexFor(metres) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (metres < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export function makeWorld(seed) {
  const rng = makeRandom(seed);
  const state = {
    seed,
    time: 0,
    distancePx: 0,
    metres: 0,
    bonus: 0,
    corn: 0,
    pies: 0,
    feathers: 0,
    lives: LIVES,
    stage: 0,
    banner: '',
    bannerTimer: 0,
    speed: RUN.baseSpeed,
    turkey: {
      x: TURKEY.x,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      grounded: true,
      canFlap: false,
      hidden: false,
      hideTimer: 0,
      hideCooldown: 0,
      stunTimer: 0,
      invulnerable: 0,
      runPhase: 0,
      standOn: null,
    },
    farmer: {
      gap: FARMER.startGap,
      searching: false,
      shout: '',
      shoutTimer: 0,
      tauntTimer: 4,
      throwTimer: 7,
      armOut: false,
    },
    obstacles: [],
    pickups: [],
    covers: [],
    thrown: [],
    particles: [],
    nextSpawnMetres: 14,
    over: null,
    escapedAt: 0,
    steps: 0,
  };
  return { state, rng };
}

export function resetWorld(world) {
  const fresh = makeWorld(world.state.seed);
  world.state = fresh.state;
  world.rng = fresh.rng;
}

function stageOf(state) {
  return stageIndexFor(state.metres);
}

function addDust(state, rng, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'dust',
      x: x + (rng() * 20 - 10),
      y: y + (rng() * 8 - 4),
      vx: -40 - rng() * 40,
      vy: -20 - rng() * 30,
      life: 0.5,
      maxLife: 0.5,
      size: 4 + rng() * 5,
      colour,
    });
  }
}

function addFeathers(state, rng, x, y) {
  const colours = ['#8a5a2b', '#d2691e', '#e8a33c', '#c0392b'];
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      kind: 'feather',
      x,
      y: y + 20,
      vx: -60 - rng() * 120,
      vy: -120 - rng() * 160,
      life: 0.9,
      maxLife: 0.9,
      size: 5 + rng() * 5,
      colour: colours[i % colours.length],
      spin: rng() * 6 - 3,
    });
  }
}

function addSparkle(state, rng, x, y, colour) {
  for (let i = 0; i < 8; i += 1) {
    state.particles.push({
      kind: 'sparkle',
      x,
      y,
      vx: rng() * 120 - 60,
      vy: rng() * 120 - 60,
      life: 0.4,
      maxLife: 0.4,
      size: 3 + rng() * 3,
      colour,
    });
  }
}

function spawnPattern(world) {
  const { state, rng } = world;
  const stage = stageOf(state);
  const x = FIELD.width + 60;
  const roll = rng();
  const gapTable = SPAWN;
  const nextGap = floatBetween(rng, gapTable.minGap[stage], gapTable.maxGap[stage]);
  state.nextSpawnMetres = state.metres + nextGap;

  const solid = (kind, extra = {}) => {
    const obstacle = {
      kind,
      x,
      y: FIELD.groundY - HEIGHTS[kind],
      width: WIDTHS[kind],
      height: HEIGHTS[kind],
      phase: rng() * Math.PI * 2,
      state: 'solid',
      timer: 0,
      ...extra,
    };
    state.obstacles.push(obstacle);
    return obstacle;
  };
  const pickup = (kind, px, py) => {
    state.pickups.push({ kind, x: px, y: py, taken: false, phase: rng() * Math.PI * 2 });
  };
  const cornArc = (cx) => {
    pickup('corn', cx - 46, FIELD.groundY - 132);
    pickup('corn', cx, FIELD.groundY - 152);
    pickup('corn', cx + 46, FIELD.groundY - 132);
  };
  const cornRow = (cx) => {
    for (let i = 0; i < 4; i += 1) pickup('corn', cx + i * 34, FIELD.groundY - 42);
  };

  if (stage === 0) {
    if (roll < 0.24) {
      solid(KIND_FENCE);
      if (rng() < 0.6) cornArc(x + 17);
    } else if (roll < 0.44) {
      solid(KIND_HAYBALE);
      if (rng() < 0.5) cornArc(x + 39);
    } else if (roll < 0.58) {
      state.obstacles.push({ kind: KIND_MUD, x, y: FIELD.groundY - 14, width: WIDTHS.mud, height: 14, phase: 0, state: 'solid', timer: 0 });
      if (rng() < 0.5) cornRow(x + 20);
    } else if (roll < 0.72) {
      cornRow(x);
      if (rng() < 0.4) cornArc(x + 170);
    } else if (roll < 0.86) {
      state.covers.push({ kind: 'haystack', x, y: FIELD.groundY - 72, width: 96, height: 72, used: false });
      if (rng() < 0.5) pickup('pie', x + 140, FIELD.groundY - 128);
    } else {
      solid(KIND_FENCE);
      solid(KIND_HAYBALE, { x: x + 150 });
      cornArc(x + 95);
    }
  } else if (stage === 1) {
    if (roll < 0.22) {
      solid(KIND_CRATE);
      if (rng() < 0.6) cornArc(x + 32);
    } else if (roll < 0.4) {
      solid(KIND_PITCHFORK);
      if (rng() < 0.5) cornArc(x + 44);
    } else if (roll < 0.56) {
      const pot = solid(KIND_POT, { x: x + 40 });
      pot.pivotY = 140;
      pot.rope = 440;
    } else if (roll < 0.7) {
      state.obstacles.push({ kind: KIND_MUD, x, y: FIELD.groundY - 14, width: WIDTHS.mud, height: 14, phase: 0, state: 'solid', timer: 0 });
      cornRow(x + 20);
    } else if (roll < 0.84) {
      state.covers.push({ kind: 'haystack', x, y: FIELD.groundY - 72, width: 96, height: 72, used: false });
      pickup('feather', x + 150, FIELD.groundY - 210);
    } else {
      solid(KIND_CRATE);
      solid(KIND_PITCHFORK, { x: x + 170 });
      cornArc(x + 110);
    }
  } else {
    if (roll < 0.24) {
      solid(KIND_OVEN);
      if (rng() < 0.5) cornArc(x + 75);
    } else if (roll < 0.42) {
      const knife = {
        kind: KIND_DROP_KNIFE,
        x: x + 30,
        y: -60,
        width: 16,
        height: 52,
        phase: 0,
        state: 'warn',
        timer: 0.7,
      };
      state.obstacles.push(knife);
      if (rng() < 0.5) cornArc(x + 120);
    } else if (roll < 0.58) {
      state.obstacles.push({ kind: KIND_GRAVY, x, y: FIELD.groundY - 14, width: WIDTHS.gravy, height: 14, phase: 0, state: 'solid', timer: 0 });
      cornRow(x + 20);
    } else if (roll < 0.74) {
      solid(KIND_ROLLINGPIN);
      if (rng() < 0.5) cornArc(x + 36);
    } else if (roll < 0.88) {
      solid(KIND_OVEN);
      const knife = {
        kind: KIND_DROP_KNIFE,
        x: x + 230,
        y: -60,
        width: 16,
        height: 52,
        phase: 0,
        state: 'warn',
        timer: 0.7,
      };
      state.obstacles.push(knife);
    } else {
      pickup('feather', x + 60, FIELD.groundY - 210);
      cornRow(x + 160);
    }
  }

  // A rare pie floats above the pattern now and then.
  if (rng() < SPAWN.pieChance) pickup('pie', x + intBetween(rng, 60, 220), FIELD.groundY - 128);
  if (rng() < SPAWN.featherChance) pickup('feather', x + intBetween(rng, 60, 220), FIELD.groundY - 205);
}

/** The turkey's box, shrunk a little so near-misses feel fair. */
function turkeyBox(state) {
  const t = state.turkey;
  return {
    x: t.x + TURKEY.shrink,
    y: t.y + 4,
    width: TURKEY.width - TURKEY.shrink * 2,
    height: TURKEY.height - 4,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Advance the world one fixed step. `input` carries edge-triggered jump/hide. */
export function stepWorld(world, dt, input) {
  const { state, rng } = world;
  let events = EVENT_NONE;
  let pickupKind = null;
  if (state.over !== null) return { events, pickup: null };
  state.steps += 1;
  state.time += dt;
  const t = state.turkey;
  const f = state.farmer;

  // --- stage ---
  const stage = stageOf(state);
  if (stage !== state.stage) {
    state.stage = stage;
    state.banner = STAGES[stage].banner;
    state.bannerTimer = 1.8;
    events |= EVENT_STAGE;
  }
  if (state.bannerTimer > 0) state.bannerTimer -= dt;

  // --- speed ---
  let speed = Math.min(
    RUN.maxSpeed,
    RUN.baseSpeed + RUN.speedPerStage * state.stage + RUN.speedPerSecond * state.time,
  );
  if (t.stunTimer > 0) speed *= RUN.stunSpeedFactor;
  const hiding = t.hidden;
  if (hiding) speed = 0;
  state.speed = speed;

  // --- timers ---
  if (t.stunTimer > 0) t.stunTimer -= dt;
  if (t.invulnerable > 0) t.invulnerable -= dt;
  if (t.hideCooldown > 0) t.hideCooldown -= dt;
  if (f.shoutTimer > 0) f.shoutTimer -= dt;
  if (f.tauntTimer > 0) {
    f.tauntTimer -= dt;
    if (f.tauntTimer <= 0) {
      f.shout = pick(rng, TAUNTS);
      f.shoutTimer = 1.6;
      f.tauntTimer = floatBetween(rng, 5, 9);
    }
  }

  // --- hide ---
  if (t.hideTimer > 0) {
    t.hideTimer -= dt;
    f.searching = true;
    if (t.hideTimer <= 0) {
      t.hidden = false;
      f.searching = false;
      f.gap = Math.min(FARMER.maxGap, f.gap + FARMER.hideGain);
      events |= EVENT_PICKUP;
      pickupKind = 'hide';
    }
  }
  if (input.hide && !t.hidden && t.hideCooldown <= 0 && t.grounded) {
    const cover = state.covers.find(
      (c) => !c.used && t.x + TURKEY.width > c.x && t.x < c.x + c.width,
    );
    if (cover) {
      cover.used = true;
      t.hidden = true;
      t.hideTimer = 1.2;
      t.hideCooldown = 4;
      f.searching = true;
      events |= EVENT_PICKUP;
      pickupKind = 'hide';
    }
  }

  // --- jump / flap ---
  if (input.jump && !t.hidden) {
    if (t.grounded) {
      t.vy = TURKEY.jumpVelocity;
      t.grounded = false;
      t.canFlap = true;
      t.standOn = null;
    } else if (t.canFlap) {
      t.vy = TURKEY.flapVelocity;
      t.canFlap = false;
    }
  }

  // --- vertical motion ---
  if (!t.grounded) {
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY - TURKEY.height) {
      t.y = FIELD.groundY - TURKEY.height;
      t.vy = 0;
      t.grounded = true;
      t.canFlap = false;
    }
  }
  t.runPhase += (speed / 60) * dt;

  // --- scroll the world ---
  const dx = speed * dt;
  state.distancePx += dx;
  state.metres = Math.floor(state.distancePx / PX_PER_METRE);
  for (const o of state.obstacles) o.x -= dx;
  for (const p of state.pickups) p.x -= dx;
  for (const c of state.covers) c.x -= dx;
  for (const k of state.thrown) k.x -= (speed + 260) * dt;

  // --- spawn ---
  if (state.metres >= state.nextSpawnMetres) spawnPattern(world);

  // --- drop-knife state machine ---
  for (const o of state.obstacles) {
    if (o.kind !== KIND_DROP_KNIFE) continue;
    if (o.state === 'warn') {
      o.timer -= dt;
      if (o.timer <= 0) {
        o.state = 'falling';
        o.timer = 0.22;
      }
    } else if (o.state === 'falling') {
      o.timer -= dt;
      o.y += (FIELD.groundY - 52 - o.y) * Math.min(1, dt / Math.max(0.01, o.timer));
      if (o.timer <= 0) {
        o.y = FIELD.groundY - 52;
        o.state = 'stuck';
        o.timer = 1.4;
        const box = turkeyBox(state);
        if (!t.hidden && t.invulnerable <= 0 && overlaps(box, { x: o.x, y: o.y, width: o.width, height: o.height })) {
          stumble(world);
          events |= EVENT_HIT;
        }
      }
    } else if (o.state === 'stuck') {
      o.timer -= dt;
      if (o.timer <= 0) o.state = 'gone';
    }
  }

  // --- farmer throws a knife from the barn onward ---
  if (state.stage >= 1 && !hiding) {
    f.throwTimer -= dt;
    if (f.throwTimer <= 0) {
      f.throwTimer = floatBetween(rng, 6, 10);
      if (f.gap < 240) {
        state.thrown.push({ x: TURKEY.x - f.gap + 30, y: FIELD.groundY - 48, width: 46, height: 16 });
      }
    }
  }

  // --- farmer gap ---
  if (!hiding) {
    if (t.stunTimer > 0) {
      f.gap -= FARMER.stunDrain * dt;
    } else if (inSlowZone(state)) {
      f.gap -= FARMER.slowDrain * dt;
    } else if (f.gap < FARMER.chaseFrom) {
      f.gap += FARMER.pullAway * dt;
    } else {
      f.gap -= FARMER.chaseDrain * dt;
    }
    f.gap = Math.max(0, Math.min(FARMER.maxGap, f.gap));
  }
  f.armOut = f.gap < 75;

  // --- collisions ---
  if (!t.hidden) {
    const box = turkeyBox(state);
    // support: standing on top of a solid obstacle
    if (!t.grounded && t.vy >= 0) {
      for (const o of state.obstacles) {
        if (!SOLID_KINDS.has(o.kind) || o.state === 'gone') continue;
        const feet = t.y + TURKEY.height;
        if (
          feet >= o.y - 6 && feet <= o.y + 14 &&
          t.x + TURKEY.width - TURKEY.shrink > o.x && t.x + TURKEY.shrink < o.x + o.width
        ) {
          t.y = o.y - TURKEY.height;
          t.vy = 0;
          t.grounded = true;
          t.canFlap = false;
          t.standOn = o;
          break;
        }
      }
    }
    if (t.grounded && t.standOn) {
      const o = t.standOn;
      if (t.x + TURKEY.width - TURKEY.shrink <= o.x || t.x + TURKEY.shrink >= o.x + o.width || o.state === 'gone') {
        t.standOn = null;
        t.grounded = false;
      } else {
        t.y = o.y - TURKEY.height;
      }
    }
    // side hits
    if (t.invulnerable <= 0) {
      for (const o of state.obstacles) {
        if (!SOLID_KINDS.has(o.kind) || o.state === 'gone') continue;
        if (o.kind === KIND_MUD || o.kind === KIND_GRAVY) continue;
        if (t.standOn === o) continue;
        // Feet already above the obstacle's top: the turkey is coming down
        // onto it, not into its side — the landing check above handles it.
        if (t.y + TURKEY.height <= o.y + 4) continue;
        if (overlaps(box, { x: o.x, y: o.y, width: o.width, height: o.height })) {
          stumble(world);
          events |= EVENT_HIT;
          break;
        }
      }
      // swinging pot bob
      for (const o of state.obstacles) {
        if (o.kind !== KIND_POT) continue;
        const bob = potBob(o, state.time);
        if (overlaps(box, { x: bob.x - 26, y: bob.y - 26, width: 52, height: 52 })) {
          stumble(world);
          events |= EVENT_HIT;
          break;
        }
      }
      // thrown knives
      for (const k of state.thrown) {
        if (overlaps(box, k)) {
          stumble(world);
          events |= EVENT_HIT;
          k.x = -9999;
          break;
        }
      }
    }
    // pickups
    for (const p of state.pickups) {
      if (p.taken) continue;
      if (overlaps(box, { x: p.x - 14, y: p.y - 14, width: 28, height: 28 })) {
        p.taken = true;
        if (p.kind === 'corn') {
          state.bonus += POINTS.corn;
          state.corn += 1;
        } else if (p.kind === 'pie') {
          state.bonus += POINTS.pie;
          state.pies += 1;
        } else {
          state.bonus += POINTS.feather;
          state.feathers += 1;
        }
        addSparkle(state, rng, p.x, p.y, p.kind === 'corn' ? '#f2c94c' : p.kind === 'pie' ? '#b5651d' : '#ffd23f');
        events |= EVENT_PICKUP;
        pickupKind = p.kind;
      }
    }
  }

  // --- oven fire is a solid obstacle already; running dust ---
  if (t.grounded && !t.hidden && state.steps % 7 === 0) {
    addDust(state, rng, t.x + 8, FIELD.groundY - 2, 1, 'rgba(190,160,120,0.7)');
  }

  // --- particles ---
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'feather') p.vy += 300 * dt;
    if (p.kind === 'dust') p.vy -= 20 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // --- cleanup ---
  state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80 && o.state !== 'gone');
  state.pickups = state.pickups.filter((p) => !p.taken && p.x > -60);
  state.covers = state.covers.filter((c) => c.x + c.width > -80);
  state.thrown = state.thrown.filter((k) => k.x > -80);

  // --- caught? ---
  if (f.gap <= 0 && state.over === null) {
    state.over = 'caught';
    state.escapedAt = state.time;
    events |= EVENT_OVER;
  }
  // --- escaped? ---
  if (state.metres >= GOAL_METRES && state.over === null) {
    state.over = 'escaped';
    state.escapedAt = state.time;
    events |= EVENT_OVER | EVENT_ESCAPED;
  }
  return { events, pickup: pickupKind };
}

function inSlowZone(state) {
  const t = state.turkey;
  if (!t.grounded) return false;
  const feet = t.y + TURKEY.height;
  if (feet < FIELD.groundY - 4) return false;
  for (const o of state.obstacles) {
    if ((o.kind === KIND_MUD || o.kind === KIND_GRAVY) && t.x + TURKEY.width > o.x && t.x < o.x + o.width) {
      return true;
    }
  }
  return false;
}

/** The swinging pot's bob position at time `now`. */
export function potBob(obstacle, now) {
  const angle = 0.9 * Math.sin(now * 1.6 + obstacle.phase);
  return {
    x: obstacle.x + Math.sin(angle) * obstacle.rope,
    y: obstacle.pivotY + Math.cos(angle) * obstacle.rope,
    angle,
  };
}

function stumble(world) {
  const { state } = world;
  const t = state.turkey;
  state.lives -= 1;
  t.stunTimer = RUN.stunSeconds;
  t.invulnerable = 1.5;
  t.vy = -260;
  t.grounded = false;
  t.standOn = null;
  state.farmer.gap = Math.max(0, state.farmer.gap - FARMER.stumbleLoss);
  addFeathers(state, world.rng, t.x + TURKEY.width / 2, t.y);
  if (state.lives <= 0) {
    state.over = 'caught';
    state.escapedAt = state.time;
  }
}

/** Current score: one point per metre plus pickup bonuses. */
export function scoreOf(state) {
  return state.metres * POINTS.metre + state.bonus;
}

export { STEP };
