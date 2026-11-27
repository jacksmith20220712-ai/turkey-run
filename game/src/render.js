// All drawing: every sprite is vector art on the canvas, no image files.
// The renderer draws the logical 1280x720 field scaled to fit the window,
// so the game looks the same on any desktop size. All motion reads the
// world's own clock, never the wall clock, so a staged scene is identical
// every time it is drawn.

import { FIELD, TURKEY, STAGES, GOAL_METRES, PALETTE, FONT } from './config.js';
import { scoreOf, potBob, KIND_POT } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, colour, align = 'left') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(43, 24, 8, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

/** The turkey, facing right, standing on (x, feetY). `pose` carries run phase and air state. */
export function drawTurkey(ctx, x, feetY, pose) {
  const { runPhase = 0, airborne = false, tilt = 0, scale = 1, blink = false } = pose;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);
  const legSwing = airborne ? 0.5 : Math.sin(runPhase * 10) * 0.7;
  // legs
  ctx.strokeStyle = PALETTE.leg;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -18);
  ctx.lineTo(-8 + Math.sin(legSwing) * 10, 0);
  ctx.moveTo(8, -18);
  ctx.lineTo(8 + Math.sin(legSwing + Math.PI) * 10, 0);
  ctx.stroke();
  // tail fan
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI / 2 + (i - 2) * 0.34;
    const spread = airborne ? 0.42 : 0.34;
    const a = -Math.PI / 2 + (i - 2) * spread;
    ctx.save();
    ctx.translate(-14, -34);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = PALETTE.tail[i];
    ctx.beginPath();
    ctx.ellipse(0, -20, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, -38, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    void angle;
  }
  // body
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, -32, 26, 22);
  ctx.fillStyle = PALETTE.turkeyBelly;
  ellipse(ctx, 6, -26, 16, 13);
  // wing
  const wingFlap = airborne ? -0.5 : Math.sin(runPhase * 10) * 0.12;
  ctx.save();
  ctx.translate(-2, -34);
  ctx.rotate(wingFlap);
  ctx.fillStyle = '#6e451f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // head
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, 20, -56, 11, 10);
  // wattle
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(26, -48, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(28, -58);
  ctx.lineTo(40, -54);
  ctx.lineTo(28, -50);
  ctx.closePath();
  ctx.fill();
  // eye: wide and panicked, or a blink line
  if (blink) {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -58);
    ctx.lineTo(24, -58);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(22, -59, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(23.5, -59, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The farmer, facing right, standing on (x, feetY). */
export function drawFarmer(ctx, x, feetY, pose) {
  const { runPhase = 0, armOut = false, searching = false, scale = 1 } = pose;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(scale, scale);
  const legSwing = Math.sin(runPhase * 11) * 0.8;
  // legs (overalls)
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -40);
  ctx.lineTo(-8 + Math.sin(legSwing) * 14, 0);
  ctx.moveTo(8, -40);
  ctx.lineTo(8 + Math.sin(legSwing + Math.PI) * 14, 0);
  ctx.stroke();
  // body: red shirt + overalls
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -18, -78, 36, 42, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -52, 28, 16);
  // arms: pumping while running, reaching when close
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (armOut) {
    ctx.moveTo(14, -70);
    ctx.lineTo(34, -66);
    ctx.moveTo(14, -62);
    ctx.lineTo(32, -52);
  } else if (searching) {
    ctx.moveTo(14, -70);
    ctx.lineTo(24, -84);
    ctx.moveTo(-14, -70);
    ctx.lineTo(-26, -58);
  } else {
    ctx.moveTo(14, -70);
    ctx.lineTo(26, -58 + Math.sin(legSwing) * 8);
    ctx.moveTo(-14, -70);
    ctx.lineTo(-26, -58 + Math.sin(legSwing + Math.PI) * 8);
  }
  ctx.stroke();
  // head + beard
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 0, -88, 13, 13);
  ctx.fillStyle = PALETTE.farmerBeard;
  ctx.beginPath();
  ctx.ellipse(2, -80, 10, 7, 0, 0, Math.PI);
  ctx.fill();
  // angry eyes
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(-4, -90, 1.8, 0, Math.PI * 2);
  ctx.arc(5, -90, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -95);
  ctx.lineTo(-1, -93);
  ctx.moveTo(8, -95);
  ctx.lineTo(2, -93);
  ctx.stroke();
  // straw hat
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -98, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -102, 11, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, state) {
  const stage = STAGES[state.stage];
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.6, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // sun
  const sunX = 1050;
  const sunY = 110;
  ctx.fillStyle = 'rgba(255, 214, 90, 0.9)';
  ellipse(ctx, sunX, sunY, 42, 42);
  ctx.fillStyle = 'rgba(255, 214, 90, 0.25)';
  ellipse(ctx, sunX, sunY, 62, 62);
  // clouds drifting with the world clock
  ctx.fillStyle = 'rgba(255, 247, 230, 0.85)';
  const drift = (state.time * 12) % 1400;
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 360 + 180 - drift) % 1400 + 1400) % 1400 - 60;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 52, 16);
    ellipse(ctx, cx + 34, cy + 6, 38, 13);
    ellipse(ctx, cx - 36, cy + 6, 34, 12);
  }
}

function drawBackdrop(ctx, state) {
  const off = (state.distancePx * 0.35) % 320;
  ctx.fillStyle = state.stage === 1 ? 'rgba(60, 35, 18, 0.9)' : 'rgba(90, 60, 30, 0.55)';
  if (state.stage === 0) {
    // rolling hills
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -320; x <= FIELD.width + 320; x += 80) {
      ctx.lineTo(x - off, FIELD.groundY - 60 - Math.sin((x - off) * 0.01) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // barn silhouette
    const bx = 900 - off;
    ctx.fillStyle = 'rgba(122, 60, 30, 0.8)';
    ctx.fillRect(bx, FIELD.groundY - 150, 130, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 12, FIELD.groundY - 150);
    ctx.lineTo(bx + 65, FIELD.groundY - 200);
    ctx.lineTo(bx + 142, FIELD.groundY - 150);
    ctx.closePath();
    ctx.fill();
  } else if (state.stage === 1) {
    // barn beams and a hayloft window
    ctx.fillStyle = 'rgba(40, 22, 10, 0.85)';
    for (let x = -off; x < FIELD.width; x += 320) {
      ctx.fillRect(x, 0, 26, FIELD.groundY);
    }
    ctx.fillStyle = 'rgba(255, 220, 130, 0.16)';
    ctx.beginPath();
    ctx.moveTo(180, 0);
    ctx.lineTo(420, 0);
    ctx.lineTo(700, FIELD.groundY);
    ctx.lineTo(420, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  } else {
    // kitchen: hanging pots and a window
    ctx.fillStyle = 'rgba(120, 70, 30, 0.5)';
    for (let x = 120 - off; x < FIELD.width; x += 320) {
      ctx.fillRect(x, 0, 6, 90);
      ctx.beginPath();
      ctx.arc(x + 3, 112, 26, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
    roundRect(ctx, 980, 60, 180, 150, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 70, 30, 0.6)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1070, 60);
    ctx.lineTo(1070, 210);
    ctx.moveTo(980, 135);
    ctx.lineTo(1160, 135);
    ctx.stroke();
  }
}

function drawGround(ctx, state) {
  const gy = FIELD.groundY;
  if (state.stage === 0) {
    ctx.fillStyle = '#7a9b4a';
    ctx.fillRect(0, gy, FIELD.width, FIELD.height - gy);
    ctx.fillStyle = '#c98d4b';
    ctx.fillRect(0, gy + 26, FIELD.width, FIELD.height - gy - 26);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = -((state.distancePx) % 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, gy + 34, 46, 4);
    }
  } else if (state.stage === 1) {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(0, gy, FIELD.width, FIELD.height - gy);
    ctx.fillStyle = '#6e5233';
    for (let x = -((state.distancePx) % 120); x < FIELD.width; x += 120) {
      ctx.fillRect(x, gy, 4, FIELD.height - gy);
    }
    ctx.fillStyle = 'rgba(232, 195, 60, 0.35)';
    for (let x = -((state.distancePx * 1.4) % 200); x < FIELD.width; x += 200) {
      ellipse(ctx, x, gy + 12, 30, 5);
    }
  } else {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, gy, FIELD.width, FIELD.height - gy);
    const tile = 40;
    for (let y = gy; y < FIELD.height; y += tile) {
      for (let x = -((state.distancePx) % (tile * 2)); x < FIELD.width; x += tile) {
        const odd = (Math.floor((x + state.distancePx) / tile) + Math.floor(y / tile)) % 2 === 0;
        ctx.fillStyle = odd ? '#d9c39a' : '#efe3c2';
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }
}

function drawHaystack(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w / 2, y - h * 0.5, x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8932a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 12 + i * 16, y + h - 6);
    ctx.quadraticCurveTo(x + 14 + i * 16, y + h / 2, x + 20 + i * 14, y + 8);
    ctx.stroke();
  }
}

function drawObstacle(ctx, o, state) {
  const gy = FIELD.groundY;
  switch (o.kind) {
    case 'fence': {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(o.x - 4, o.y, 8, o.height);
      ctx.fillRect(o.x + o.width - 4, o.y, 8, o.height);
      ctx.fillRect(o.x - 8, o.y + 8, o.width + 16, 10);
      ctx.fillRect(o.x - 8, o.y + 30, o.width + 16, 10);
      break;
    }
    case 'haybale': {
      ctx.fillStyle = PALETTE.hay;
      roundRect(ctx, o.x, o.y, o.width, o.height, 14);
      ctx.fill();
      ctx.strokeStyle = '#b8932a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, 9, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'mud':
    case 'gravy': {
      ctx.fillStyle = o.kind === 'mud' ? PALETTE.mud : PALETTE.gravy;
      ellipse(ctx, o.x + o.width / 2, gy - 4, o.width / 2, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ellipse(ctx, o.x + o.width * 0.3, gy - 8, 10, 3);
      ellipse(ctx, o.x + o.width * 0.7, gy - 6, 7, 2.5);
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(o.x, o.y, o.width, o.height);
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.strokeRect(o.x + 2, o.y + 2, o.width - 4, o.height - 4);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + o.width, o.y + o.height);
      ctx.moveTo(o.x + o.width, o.y);
      ctx.lineTo(o.x, o.y + o.height);
      ctx.stroke();
      break;
    }
    case 'pitchfork': {
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(o.x + 10, gy);
      ctx.lineTo(o.x + o.width - 10, o.y + 10);
      ctx.stroke();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x + o.width - 34 + i * 12, o.y + 16);
        ctx.lineTo(o.x + o.width - 28 + i * 12, o.y - 4);
        ctx.stroke();
      }
      break;
    }
    case 'pot': {
      const bob = potBob(o, state.time);
      ctx.strokeStyle = '#3b2f2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x, o.pivotY);
      ctx.lineTo(bob.x, bob.y);
      ctx.stroke();
      ctx.fillStyle = '#5a5f6a';
      ctx.beginPath();
      ctx.arc(bob.x, bob.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b3f47';
      ctx.beginPath();
      ctx.arc(bob.x, bob.y, 26, Math.PI, 0);
      ctx.fill();
      break;
    }
    case 'oven': {
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(ctx, o.x, o.y, o.width, o.height, 8);
      ctx.fill();
      ctx.fillStyle = '#3b3f47';
      roundRect(ctx, o.x + 14, o.y + 30, o.width - 28, 56, 6);
      ctx.fill();
      // fire glow in the oven window
      const flicker = 0.7 + Math.sin(state.time * 13 + o.x) * 0.3;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 0, ${0.55 + 0.3 * flicker})`;
      roundRect(ctx, o.x + 20, o.y + 36, o.width - 40, 44, 4);
      ctx.fill();
      ctx.fillStyle = '#d9a05b';
      roundRect(ctx, o.x + 10, o.y - 8, 34, 10, 4);
      ctx.fill();
      // warning sign
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(o.x + o.width / 2, o.y + 96);
      ctx.lineTo(o.x + o.width / 2 + 12, o.y + 114);
      ctx.lineTo(o.x + o.width / 2 - 12, o.y + 114);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#222';
      text(ctx, '!', o.x + o.width / 2, o.y + 111, 14, '#222', 'center');
      break;
    }
    case 'rollingpin': {
      ctx.save();
      ctx.translate(o.x + o.width / 2, gy - 13);
      ctx.rotate(-state.distancePx / 24);
      ctx.fillStyle = '#c98d5a';
      roundRect(ctx, -36, -13, 72, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-44, -5, 10, 10);
      ctx.fillRect(34, -5, 10, 10);
      ctx.restore();
      break;
    }
    case 'dropknife': {
      if (o.state === 'warn') {
        const flash = Math.sin(state.time * 18) > 0 ? 1 : 0.35;
        ctx.fillStyle = `rgba(255, 60, 40, ${flash})`;
        ctx.beginPath();
        ctx.moveTo(o.x + 8, gy - 4);
        ctx.lineTo(o.x + 20, gy - 30);
        ctx.lineTo(o.x - 4, gy - 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 60, 40, ${flash})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(o.x + 8, 0);
        ctx.lineTo(o.x + 8, gy - 32);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (o.state === 'falling') {
        drawKnife(ctx, o.x + 8, o.y + 26, -0.4);
      } else if (o.state === 'stuck') {
        drawKnife(ctx, o.x + 8, gy - 26, -0.5);
      }
      break;
    }
    default:
      break;
  }
}

function drawKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(10, 6);
  ctx.lineTo(0, 14);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(-2, -22, 3, 24);
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-6, 12, 12, 12);
  ctx.restore();
}

function drawPickup(ctx, p, state) {
  const bob = Math.sin(state.time * 4 + p.phase) * 4;
  const y = p.y + bob;
  if (p.kind === 'corn') {
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, y + 8);
    ctx.lineTo(p.x - 16, y + 18);
    ctx.lineTo(p.x - 4, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x + 10, y + 8);
    ctx.lineTo(p.x + 16, y + 18);
    ctx.lineTo(p.x + 4, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(p.x, y, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a416';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(p.x + i * 5 - 1, y - 10, 2, 20);
    }
  } else if (p.kind === 'pie') {
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.moveTo(p.x - 14, y + 8);
    ctx.lineTo(p.x + 14, y + 8);
    ctx.lineTo(p.x, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8c98f';
    ctx.beginPath();
    ctx.moveTo(p.x - 14, y + 8);
    ctx.lineTo(p.x + 14, y + 8);
    ctx.lineTo(p.x + 11, y + 12);
    ctx.lineTo(p.x - 11, y + 12);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(p.x, y);
    ctx.rotate(Math.sin(state.time * 3 + p.phase) * 0.3);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(0, -12, 2.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    if (p.kind === 'feather') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin * p.life);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'sparkle') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size * 0.7);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFarmerWithBubble(ctx, state) {
  const t = state.turkey;
  const f = state.farmer;
  const fx = Math.max(24, t.x - f.gap);
  const fy = FIELD.groundY;
  drawFarmer(ctx, fx, fy, {
    runPhase: t.runPhase,
    armOut: f.armOut,
    searching: f.searching,
  });
  if (f.shoutTimer > 0 && f.shout) {
    ctx.font = `bold 17px ${FONT}`;
    const w = ctx.measureText(f.shout).width + 22;
    const bx = Math.min(fx + 20, FIELD.width - w - 10);
    const by = fy - 150;
    ctx.fillStyle = 'rgba(255, 247, 230, 0.95)';
    roundRect(ctx, bx, by, w, 32, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx + 14, by + 32);
    ctx.lineTo(bx + 26, by + 44);
    ctx.lineTo(bx + 30, by + 32);
    ctx.closePath();
    ctx.fill();
    text(ctx, f.shout, bx + 11, by + 22, 17, '#5a2c12');
  }
  if (f.searching) {
    outlinedText(ctx, '?', fx + 6, fy - 130, 40, PALETTE.gold, 'center');
  }
  if (f.armOut && !f.searching) {
    outlinedText(ctx, '!', fx + 34, fy - 130, 40, PALETTE.danger, 'center');
  }
}

function drawHud(ctx, state, best) {
  const score = scoreOf(state);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 12, 1256, 56, 12);
  ctx.fill();
  text(ctx, `SCORE ${score}`, 28, 48, 26, PALETTE.text);
  text(ctx, `BEST ${Math.max(best, score)}`, 240, 48, 20, PALETTE.muted);
  // distance progress
  const barX = 430;
  const barW = 420;
  const barY = 30;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, 18, 9);
  ctx.fill();
  const progress = Math.min(1, state.metres / GOAL_METRES);
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, barX, barY, Math.max(18, barW * progress), 18, 9);
  ctx.fill();
  text(ctx, `${state.metres}m / ${GOAL_METRES}m`, barX + barW / 2, barY + 15, 15, '#3b2c12', 'center');
  text(ctx, STAGES[state.stage].name, barX + barW + 16, 48, 20, PALETTE.text);
  // lives as hearts
  for (let i = 0; i < 3; i += 1) {
    const hx = 1150 + i * 36;
    const hy = 40;
    ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 6);
    ctx.bezierCurveTo(hx - 12, hy - 6, hx - 4, hy - 14, hx, hy - 6);
    ctx.bezierCurveTo(hx + 4, hy - 14, hx + 12, hy - 6, hx, hy + 6);
    ctx.fill();
  }
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(43, 24, 8, 0.85)';
  ctx.strokeText('SPACE jump · SPACE x2 flap · DOWN hide · P pause · M sound', 28, 700);
  ctx.fillStyle = 'rgba(255,247,230,0.95)';
  ctx.fillText('SPACE jump · SPACE x2 flap · DOWN hide · P pause · M sound', 28, 700);
  if (state.bannerTimer > 0) {
    const alpha = Math.min(1, state.bannerTimer);
    ctx.globalAlpha = alpha;
    outlinedText(ctx, state.banner, FIELD.width / 2, 190, 46, PALETTE.gold, 'center');
    ctx.globalAlpha = 1;
  }
  if (state.farmer.gap < 75 && state.over === null) {
    const pulse = 0.6 + Math.sin(state.time * 10) * 0.4;
    ctx.globalAlpha = pulse;
    outlinedText(ctx, "HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 240, 30, PALETTE.danger, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(43, 24, 8, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawTurkey(ctx, 300, 560, { runPhase: 0.4, scale: 2.1 });
  drawFarmer(ctx, 1000, 560, { runPhase: 0.2, armOut: true, scale: 1.7 });
  outlinedText(ctx, "GOBBLE'S", FIELD.width / 2, 150, 84, PALETTE.gold, 'center');
  outlinedText(ctx, 'GREAT ESCAPE', FIELD.width / 2, 232, 84, PALETTE.text, 'center');
  text(ctx, 'Thanksgiving morning. The farmer wants dinner. You are dinner.', FIELD.width / 2, 282, 24, PALETTE.muted, 'center');
  text(ctx, 'Run 1000 m from the farmyard, through the barn and the kitchen, to the forest gate.', FIELD.width / 2, 316, 20, PALETTE.text, 'center');
  text(ctx, 'Jump the fences, the oven and the knives. Hide in the haystacks. Grab the corn.', FIELD.width / 2, 344, 20, PALETTE.text, 'center');
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 390, 380, 500, 118, 14);
  ctx.fill();
  text(ctx, 'SPACE / CLICK  jump  (again mid-air: flap)', FIELD.width / 2, 420, 20, PALETTE.text, 'center');
  text(ctx, 'DOWN near a haystack  hide from the farmer', FIELD.width / 2, 452, 20, PALETTE.text, 'center');
  text(ctx, 'P pause · M sound · R restart after the end', FIELD.width / 2, 484, 20, PALETTE.text, 'center');
  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 580, 32, PALETTE.gold, 'center');
  ctx.globalAlpha = 1;
  if (best > 0) text(ctx, `BEST SCORE ${best}`, FIELD.width / 2, 630, 20, PALETTE.muted, 'center');
}

function drawEnd(ctx, state, best) {
  const score = scoreOf(state);
  const escaped = state.over === 'escaped';
  // A solid backdrop of its own, so the end screen reads on any stage.
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  if (escaped) {
    grad.addColorStop(0, '#2d5a27');
    grad.addColorStop(0.6, '#4a7a35');
    grad.addColorStop(1, '#8a9b4a');
  } else {
    grad.addColorStop(0, '#4a1a12');
    grad.addColorStop(0.6, '#33100a');
    grad.addColorStop(1, '#1c0805');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (escaped) {
    // forest gate: pine silhouettes at the edges and a golden sun
    ctx.fillStyle = 'rgba(255, 214, 90, 0.9)';
    ellipse(ctx, 1080, 120, 46, 46);
    ctx.fillStyle = '#1e4420';
    for (const tx of [60, 150, 1140, 1230]) {
      ctx.beginPath();
      ctx.moveTo(tx - 55, FIELD.groundY);
      ctx.lineTo(tx, FIELD.groundY - 260);
      ctx.lineTo(tx + 55, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5a7a35';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  } else {
    ctx.fillStyle = '#241109';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  }
  if (escaped) {
    drawTurkey(ctx, 300, 560, { runPhase: 0.3, scale: 2.1 });
    ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + state.time * 0.2;
      ellipse(ctx, 300 + Math.cos(a) * 150, 430 + Math.sin(a) * 90, 5, 5);
    }
    outlinedText(ctx, 'ESCAPED!', FIELD.width / 2, 170, 88, PALETTE.gold, 'center');
    text(ctx, 'Gobble made it to the forest. Thanksgiving is cancelled.', FIELD.width / 2, 220, 24, PALETTE.text, 'center');
  } else {
    drawFarmer(ctx, 980, 560, { runPhase: 0, armOut: true, scale: 1.9 });
    drawTurkey(ctx, 300, 560, { runPhase: 0, tilt: 0.5, scale: 1.6 });
    outlinedText(ctx, 'CAUGHT!', FIELD.width / 2, 170, 88, PALETTE.danger, 'center');
    text(ctx, 'The farmer got his Thanksgiving dinner after all.', FIELD.width / 2, 220, 24, PALETTE.text, 'center');
  }
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 390, 260, 500, 190, 14);
  ctx.fill();
  text(ctx, `SCORE  ${score}`, FIELD.width / 2, 306, 26, PALETTE.text, 'center');
  text(ctx, `DISTANCE  ${state.metres}m / ${GOAL_METRES}m`, FIELD.width / 2, 342, 22, PALETTE.text, 'center');
  text(ctx, `CORN ${state.corn}   PIE ${state.pies}   FEATHERS ${state.feathers}`, FIELD.width / 2, 378, 22, PALETTE.text, 'center');
  const seconds = Math.floor(state.escapedAt);
  text(ctx, `TIME  ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}   BEST ${Math.max(best, score)}`, FIELD.width / 2, 414, 22, PALETTE.muted, 'center');
  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 520, 30, PALETTE.gold, 'center');
  ctx.globalAlpha = 1;
}

/** Draw one frame. `screen` is title / play / over; `paused` draws the pause veil. */
export function drawFrame(ctx, view, state, screen, best, paused) {
  const scale = Math.min(view.width / FIELD.width, view.height / FIELD.height);
  const offsetX = (view.width - FIELD.width * scale) / 2;
  const offsetY = (view.height - FIELD.height * scale) / 2;
  ctx.save();
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.fillStyle = STAGES[state.stage].sky[2];
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();

  drawSky(ctx, state);
  drawBackdrop(ctx, state);
  drawGround(ctx, state);

  // haystacks (hide spots) sit behind the turkey, unless it hides inside one
  const t = state.turkey;
  const hiddenCover = t.hidden
    ? state.covers.find((c) => t.x + TURKEY.width > c.x && t.x < c.x + c.width)
    : null;
  for (const c of state.covers) {
    if (c !== hiddenCover) drawHaystack(ctx, c.x, c.y, c.width, c.height);
  }
  for (const o of state.obstacles) drawObstacle(ctx, o, state);
  for (const p of state.pickups) drawPickup(ctx, p, state);
  for (const k of state.thrown) drawKnife(ctx, k.x + 23, k.y + 8, 0.15);

  // the turkey and the farmer are the actors of the play screen only: the
  // title and end screens draw their own larger art of them.
  if (screen === SCREEN_PLAY) {
    // the turkey, blinking while invulnerable after a hit
    const blink = t.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (!blink) {
      const airborne = !t.grounded;
      const tilt = airborne ? Math.max(-0.25, Math.min(0.3, t.vy / 2400)) : 0;
      drawTurkey(ctx, t.x, t.y + TURKEY.height, {
        runPhase: t.runPhase,
        airborne,
        tilt,
      });
    }
    if (hiddenCover) drawHaystack(ctx, hiddenCover.x, hiddenCover.y, hiddenCover.width, hiddenCover.height);
    if (t.hidden) {
      text(ctx, 'z z z', t.x + 28, t.y - 12, 22, PALETTE.text, 'center');
    }

    drawFarmerWithBubble(ctx, state);
    drawParticles(ctx, state);
  }

  if (screen === SCREEN_PLAY) drawHud(ctx, state, best);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  if (screen === SCREEN_OVER) drawEnd(ctx, state, best);
  if (paused && screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlinedText(ctx, 'PAUSED', FIELD.width / 2, 330, 64, PALETTE.text, 'center');
    text(ctx, 'Press P to keep running', FIELD.width / 2, 380, 22, PALETTE.muted, 'center');
  }
  ctx.restore();
  ctx.restore();
}
