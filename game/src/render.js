// All drawing for Gobble Dash: autumn farmyard, the turkey, the farmer,
// the oven, knives, and the title / HUD / end screens. Pure canvas 2D.
import { W, H, GROUND_Y, GOAL_M, TURKEY, SCREENS, COLORS as C } from './config.js';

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

function text(ctx, s, x, y, font, color, align = 'left', outline = null) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- Background -----------------------------------------------------------

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(0.55, C.skyMid);
  g.addColorStop(1, C.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND_Y + 2);
  // Sun.
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 830, 78, 34, 34);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ellipse(ctx, 830, 78, 52, 52);
  // Clouds.
  ctx.fillStyle = 'rgba(255, 250, 238, 0.9)';
  for (const c of world.clouds) {
    ellipse(ctx, c.x, c.y, 42 * c.s, 16 * c.s);
    ellipse(ctx, c.x + 26 * c.s, c.y + 5, 30 * c.s, 13 * c.s);
    ellipse(ctx, c.x - 28 * c.s, c.y + 6, 28 * c.s, 12 * c.s);
  }
  // Distant hills.
  ctx.fillStyle = C.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) {
    const y = GROUND_Y - 78 - Math.sin((x + world.bgX * 0.15) * 0.006) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) {
    const y = GROUND_Y - 34 - Math.sin((x + world.bgX * 0.3) * 0.009 + 2) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, world) {
  const x = world.barnX;
  const y = GROUND_Y - 150;
  ctx.fillStyle = C.barn;
  ctx.fillRect(x, y, 190, 150);
  ctx.fillStyle = C.barnRoof;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + 95, y - 52);
  ctx.lineTo(x + 202, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 70, y + 150);
  ctx.lineTo(x + 70, y + 78);
  ctx.lineTo(x + 120, y + 78);
  ctx.lineTo(x + 120, y + 150);
  ctx.moveTo(x + 70, y + 78);
  ctx.lineTo(x + 120, y + 150);
  ctx.moveTo(x + 120, y + 78);
  ctx.lineTo(x + 70, y + 150);
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(x + 24, y + 26, 34, 30);
  ctx.fillRect(x + 132, y + 26, 34, 30);
  ctx.fillStyle = C.titleBrown;
  text(ctx, 'FARM', x + 95, y + 52, 'bold 15px Georgia, serif', C.titleBrown, 'center');
}

function drawGround(ctx, world) {
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, GROUND_Y, W, 12);
  ctx.fillStyle = C.grassDark;
  for (let x = -((world.bgX * 1) % 46); x < W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 12);
    ctx.lineTo(x + 5, GROUND_Y + 2);
    ctx.lineTo(x + 10, GROUND_Y + 12);
    ctx.closePath();
    ctx.fill();
  }
  // Dirt speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = -((world.bgX) % 90); x < W; x += 90) {
    ellipse(ctx, x + 30, GROUND_Y + 42, 14, 4);
    ellipse(ctx, x + 66, GROUND_Y + 66, 10, 3);
  }
  // Fence posts scrolling past.
  ctx.fillStyle = C.fence;
  for (let x = -((world.bgX) % 150); x < W; x += 150) {
    ctx.fillRect(x, GROUND_Y - 44, 8, 44);
    ctx.fillRect(x + 150 - 8, GROUND_Y - 44, 0, 0);
  }
  ctx.fillStyle = '#7d5732';
  ctx.fillRect(0, GROUND_Y - 40, W, 6);
  ctx.fillRect(0, GROUND_Y - 24, W, 6);
}

// ---- Characters -----------------------------------------------------------

export function drawTurkey(ctx, world, x, y, scale = 1, opts = {}) {
  const t = world.turkey;
  const sliding = opts.sliding ?? t.sliding;
  const phase = opts.phase ?? t.runPhase;
  const invuln = opts.invuln ?? (t.invulnT > 0 && Math.floor(world.time * 12) % 2 === 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (invuln) ctx.globalAlpha = 0.45;
  const bodyY = sliding ? 34 : 26;
  const bodyRX = sliding ? 34 : 26;
  const bodyRY = sliding ? 15 : 22;
  // Tail fan.
  ctx.save();
  ctx.translate(-22, bodyY - 6);
  const fan = [-0.62, -0.31, 0, 0.31, 0.62];
  const fanColors = [C.tailB, C.tailA, C.tailC, C.tailA, C.tailB];
  fan.forEach((a, i) => {
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = fanColors[i];
    ctx.beginPath();
    ctx.ellipse(-8, -26, 7, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(-8, -44, 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  // Legs (running) or tucked (air / slide).
  const grounded = opts.grounded ?? t.grounded;
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (grounded && !sliding) {
    const s1 = Math.sin(phase) * 10;
    const s2 = Math.sin(phase + Math.PI) * 10;
    ctx.beginPath();
    ctx.moveTo(-4, bodyY + bodyRY - 4);
    ctx.lineTo(-4 + s1, 52);
    ctx.moveTo(8, bodyY + bodyRY - 4);
    ctx.lineTo(8 + s2, 52);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, bodyY + bodyRY - 4);
    ctx.lineTo(-10, 50);
    ctx.moveTo(8, bodyY + bodyRY - 4);
    ctx.lineTo(14, 50);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = C.turkeyBody;
  ellipse(ctx, 0, bodyY, bodyRX, bodyRY);
  ctx.fillStyle = C.turkeyDark;
  ellipse(ctx, -6, bodyY + 8, bodyRX - 8, bodyRY - 10);
  // Wing.
  ctx.fillStyle = C.turkeyWing;
  ctx.save();
  ctx.translate(-2, bodyY - 2);
  ctx.rotate(sliding ? -0.2 : (grounded ? Math.sin(phase) * 0.15 : -0.7));
  ctx.beginPath();
  ctx.ellipse(-4, 2, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck + head.
  const headX = sliding ? 30 : 24;
  const headY = sliding ? bodyY - 6 : bodyY - 26;
  ctx.strokeStyle = C.turkeyBody;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(16, bodyY - 8);
  ctx.quadraticCurveTo(24, headY + 8, headX, headY + 4);
  ctx.stroke();
  ctx.fillStyle = C.turkeyBody;
  ellipse(ctx, headX, headY, 11, 10);
  // Beak.
  ctx.fillStyle = C.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 20, headY + 2);
  ctx.lineTo(headX + 8, headY + 6);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = C.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 9, headY + 9, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#fff';
  ellipse(ctx, headX + 3, headY - 4, 3.4, 3.4);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, headX + 4, headY - 4, 1.8, 1.8);
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  // Farmer runs behind the turkey; closer as the gap shrinks.
  const fx = world.turkey.x - 118 - gap * 1.55;
  if (fx < -110) return;
  const run = world.time * 11;
  const fy = GROUND_Y;
  ctx.save();
  ctx.translate(fx, fy);
  const bob = Math.abs(Math.sin(run)) * -4;
  ctx.translate(0, bob);
  // Legs.
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const s1 = Math.sin(run) * 12;
  const s2 = Math.sin(run + Math.PI) * 12;
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + s1, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 + s2, 0);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = C.farmerOveralls;
  ctx.fillRect(-14, -92, 30, 44);
  ctx.fillStyle = C.farmerShirt;
  ctx.fillRect(-16, -104, 34, 18);
  ctx.fillStyle = C.farmerOveralls;
  ctx.fillRect(-14, -104, 6, 16);
  ctx.fillRect(10, -104, 6, 16);
  // Arms reaching forward, one holding a pitchfork.
  ctx.strokeStyle = C.farmerShirt;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, -98);
  ctx.lineTo(30, -82 + Math.sin(run) * 3);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, -118);
  ctx.lineTo(38, -70);
  ctx.stroke();
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(30 + i * 6, -118);
    ctx.lineTo(30 + i * 7, -130);
    ctx.stroke();
  }
  // Head + hat.
  ctx.fillStyle = C.farmerSkin;
  ellipse(ctx, 2, -116, 13, 13);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 2, -116, 13, 5);
  ctx.fillStyle = C.farmerHat;
  ctx.beginPath();
  ctx.ellipse(2, -126, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -140, 24, 15);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-10, -128, 24, 4);
  // Angry eye + moustache.
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, 9, -118, 2, 2);
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -108);
  ctx.lineTo(14, -108);
  ctx.stroke();
  ctx.restore();
  // "Catch him!" shout when close.
  if (gap < 34 && world.screen === SCREENS.PLAY) {
    text(ctx, 'COME BACK HERE!', fx + 20, GROUND_Y - 168, 'bold 15px Georgia, serif', '#fff', 'left', '#5a3413');
  }
}

// ---- Obstacles & pickups ---------------------------------------------------

function drawObstacle(ctx, world, o) {
  if (o.kind === 'fence') {
    ctx.fillStyle = C.fence;
    ctx.fillRect(o.x, o.y, 6, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y, 6, o.h);
    ctx.fillStyle = '#7d5732';
    ctx.fillRect(o.x - 4, o.y + 8, o.w + 8, 7);
    ctx.fillRect(o.x - 4, o.y + 30, o.w + 8, 7);
    ctx.fillRect(o.x - 4, o.y + 50, o.w + 8, 7);
  } else if (o.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2);
    ctx.strokeStyle = '#b07f2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 8, o.h / 2 - 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 4, o.h / 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a2a';
    for (let i = 0; i < 5; i += 1) {
      const a = -0.6 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y + o.h / 2);
      ctx.lineTo(o.x + o.w / 2 + Math.cos(a) * (o.w / 2 - 2), o.y + o.h / 2 + Math.sin(a) * (o.h / 2 - 2));
      ctx.stroke();
    }
  } else if (o.kind === 'oven') {
    ctx.fillStyle = C.ovenBrick;
    roundRect(ctx, o.x, o.y, o.w, o.h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 4; r += 1) {
      ctx.beginPath();
      ctx.moveTo(o.x + 4, o.y + 14 + r * 22);
      ctx.lineTo(o.x + o.w - 4, o.y + 14 + r * 22);
      ctx.stroke();
    }
    // Arched mouth with fire.
    ctx.fillStyle = C.ovenDark;
    ctx.beginPath();
    ctx.moveTo(o.x + 22, o.y + o.h);
    ctx.lineTo(o.x + 22, o.y + 58);
    ctx.arc(o.x + o.w / 2, o.y + 58, 24, Math.PI, 0);
    ctx.lineTo(o.x + o.w - 22, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    const flick = Math.sin(world.time * 9 + o.x) * 4;
    ctx.fillStyle = C.fireB;
    ctx.beginPath();
    ctx.moveTo(o.x + 30, o.y + o.h);
    ctx.quadraticCurveTo(o.x + 34 + flick, o.y + 58, o.x + o.w / 2, o.y + 52);
    ctx.quadraticCurveTo(o.x + o.w - 34 - flick, o.y + 58, o.x + o.w - 30, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.fireA;
    ctx.beginPath();
    ctx.moveTo(o.x + 38, o.y + o.h);
    ctx.quadraticCurveTo(o.x + 42, o.y + 70, o.x + o.w / 2, o.y + 64);
    ctx.quadraticCurveTo(o.x + o.w - 42, o.y + 70, o.x + o.w - 38, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    // Chimney + smoke.
    ctx.fillStyle = C.ovenDark;
    ctx.fillRect(o.x + o.w - 26, o.y - 22, 16, 24);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      const sy = o.y - 30 - i * 16 - ((world.time * 22 + i * 30) % 48);
      ellipse(ctx, o.x + o.w - 18 + Math.sin(world.time * 2 + i) * 5, sy, 7 - i, 6 - i);
    }
    text(ctx, 'HOT!', o.x + o.w / 2, o.y - 8, 'bold 13px Georgia, serif', '#ff5a3c', 'center', '#fff');
  } else if (o.kind === 'puddle') {
    ctx.fillStyle = '#6e4a26';
    ellipse(ctx, o.x + o.w / 2, o.y + 5, o.w / 2, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ellipse(ctx, o.x + o.w / 2 - 14, o.y + 3, 16, 3);
    text(ctx, 'MUD', o.x + o.w / 2, o.y - 12, 'bold 11px Georgia, serif', '#8a6a42', 'center');
  } else if (o.kind === 'knife') {
    if (o.state === 'warn') {
      const blink = Math.floor(world.time * 8) % 2 === 0;
      ctx.fillStyle = blink ? 'rgba(255, 60, 40, 0.5)' : 'rgba(255, 60, 40, 0.25)';
      ellipse(ctx, o.x + 10, GROUND_Y + 4, 26, 7);
      text(ctx, '!', o.x + 10, GROUND_Y - 26, 'bold 26px Georgia, serif', '#ff3c28', 'center', '#fff');
      return;
    }
    ctx.save();
    ctx.translate(o.x + 10, o.y + 8);
    ctx.rotate(o.state === 'falling' ? 0.12 : 0);
    // Blade.
    ctx.fillStyle = C.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(7, 40);
    ctx.lineTo(0, 56);
    ctx.lineTo(-7, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-4, 4, 3, 34);
    // Handle.
    ctx.fillStyle = C.knifeHandle;
    roundRect(ctx, -6, -16, 12, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(-6, -2, 12, 3);
    ctx.restore();
    if (o.state === 'stuck') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ellipse(ctx, o.x + 10, GROUND_Y + 4, 16, 4);
    }
  } else if (o.kind === 'swinger') {
    // A branch the farmer rigged: a carving knife swings on a rope.
    const pivotX = o.x + 8;
    const pivotY = o.y;
    const bx = pivotX + Math.sin(o.angle) * o.len;
    const by = pivotY + Math.cos(o.angle) * o.len;
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x - 26, GROUND_Y);
    ctx.lineTo(o.x + 8, o.y);
    ctx.stroke();
    ctx.fillStyle = C.fence;
    ctx.fillRect(o.x - 30, GROUND_Y - 8, 8, 8);
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(o.angle + 0.5);
    ctx.fillStyle = C.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(5, -20);
    ctx.lineTo(5, 8);
    ctx.lineTo(0, 20);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.knifeHandle;
    roundRect(ctx, -4, -30, 8, 12, 3);
    ctx.fill();
    ctx.restore();
    text(ctx, 'DUCK!', pivotX, o.y - 14, 'bold 12px Georgia, serif', '#ff3c28', 'center', '#fff');
  }
}

function drawPickup(ctx, world, p) {
  const bobY = Math.sin(p.bob * 3) * 4;
  const y = p.y + bobY;
  if (p.kind === 'corn') {
    ctx.save();
    ctx.translate(p.x + 13, y + 13);
    ctx.rotate(Math.sin(p.bob) * 0.15);
    ctx.fillStyle = C.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-18, 12, -8, 14);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let r = -1; r <= 1; r += 1) {
      for (let c = -1; c <= 1; c += 1) {
        ellipse(ctx, c * 5, r * 7, 1.6, 1.6);
      }
    }
    ctx.restore();
  } else if (p.kind === 'feather') {
    ctx.save();
    ctx.translate(p.x + 15, y + 15);
    ctx.rotate(Math.sin(p.bob * 2) * 0.3);
    ctx.fillStyle = C.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(4, 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ellipse(ctx, -2, -6, 2.5, 5);
    ctx.restore();
  } else if (p.kind === 'heart') {
    ctx.save();
    ctx.translate(p.x + 15, y + 14);
    const s = 1 + Math.sin(p.bob * 4) * 0.12;
    ctx.scale(s, s);
    ctx.fillStyle = C.heart;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-14, -2, -10, -12, 0, -5);
    ctx.bezierCurveTo(10, -12, 14, -2, 0, 10);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    if (p.kind === 'leaf' || p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y, 'bold 16px Georgia, serif', f.color, 'left', '#fff');
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ------------------------------------------------------------------

function drawHUD(ctx, world) {
  ctx.fillStyle = C.hudBg;
  roundRect(ctx, 12, 10, 300, 62, 10);
  ctx.fill();
  text(ctx, `SCORE  ${Math.floor(world.score)}`, 26, 30, 'bold 20px Georgia, serif', C.hudText);
  text(ctx, `BEST  ${Math.floor(world.best)}`, 26, 56, '15px Georgia, serif', '#ffd9a3');
  // Distance progress.
  const px = 330;
  const pw = 300;
  ctx.fillStyle = C.hudBg;
  roundRect(ctx, px, 10, pw, 62, 10);
  ctx.fill();
  text(ctx, 'TO THE FOREST', px + 12, 28, 'bold 12px Georgia, serif', '#ffd9a3');
  text(ctx, `${Math.floor(world.distanceM)}m / ${GOAL_M}m`, px + pw - 12, 28, 'bold 13px Georgia, serif', C.hudText, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, px + 12, 42, pw - 24, 12, 6);
  ctx.fill();
  const frac = Math.min(1, world.distanceM / GOAL_M);
  ctx.fillStyle = '#7fae4c';
  roundRect(ctx, px + 12, 42, (pw - 24) * frac, 12, 6);
  ctx.fill();
  // Gate marker.
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(px + 12 + (pw - 24) - 3, 38, 6, 20);
  // Lives (hearts).
  ctx.fillStyle = C.hudBg;
  roundRect(ctx, W - 178, 10, 166, 62, 10);
  ctx.fill();
  text(ctx, 'LIVES', W - 164, 28, 'bold 12px Georgia, serif', '#ffd9a3');
  for (let i = 0; i < 3; i += 1) {
    const hx = W - 158 + i * 34;
    const hy = 52;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = i < world.lives ? C.heart : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-12, -2, -9, -10, 0, -4);
    ctx.bezierCurveTo(9, -10, 12, -2, 0, 8);
    ctx.fill();
    ctx.restore();
  }
  // Farmer gap meter.
  ctx.fillStyle = C.hudBg;
  roundRect(ctx, 12, H - 52, 220, 40, 10);
  ctx.fill();
  text(ctx, 'FARMER', 24, H - 32, 'bold 12px Georgia, serif', '#ffb08a');
  const gw = 130;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 92, H - 38, gw, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.farmerGap < 30 ? '#ff5a3c' : '#ffd23f';
  roundRect(ctx, 92, H - 38, gw * (world.farmerGap / 100), 12, 6);
  ctx.fill();
  // Controls hint.
  text(ctx, 'SPACE jump (x2)  •  DOWN slide  •  ← → move  •  P pause  •  M sound',
    W - 14, H - 32, '13px Georgia, serif', 'rgba(255,246,224,0.85)', 'right');
}

// ---- Screens ---------------------------------------------------------------

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(60, 30, 5, 0.35)';
  ctx.fillRect(0, 0, W, H);
  // Big turkey mascot.
  drawTurkey(ctx, world, 150, 300, 2.1, { phase: world.time * 9, grounded: true, sliding: false, invuln: false });
  text(ctx, 'GOBBLE DASH', W / 2 + 60, 120, 'bold 74px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  text(ctx, 'A TURKEY ESCAPE GAME', W / 2 + 60, 168, 'bold 22px Georgia, serif', '#ffd23f', 'center', '#5a3413');
  text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', W / 2 + 60, 208, '18px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  text(ctx, 'Run 1500 m to the forest. Dodge the oven and the carving knives.', W / 2 + 60, 234, '18px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS SPACE OR CLICK TO RUN', W / 2 + 60, 300, 'bold 24px Georgia, serif', '#ffffff', 'center', '#5a3413');
  text(ctx, 'SPACE / CLICK — jump (twice for a double jump)', W / 2 + 60, 348, '16px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  text(ctx, 'DOWN — slide under swinging knives    ← → — dodge falling knives', W / 2 + 60, 374, '16px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  text(ctx, 'Grab corn for points, golden feathers for +50, hearts for a life.', W / 2 + 60, 400, '16px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  if (world.best > 0) text(ctx, `BEST SCORE: ${Math.floor(world.best)}`, W / 2 + 60, 442, 'bold 18px Georgia, serif', '#ffd23f', 'center', '#5a3413');
  text(ctx, 'An original game — no turkeys were harmed (yet).', W / 2 + 60, 500, 'italic 14px Georgia, serif', 'rgba(255,246,224,0.8)', 'center');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(40, 8, 4, 0.55)';
  ctx.fillRect(0, 0, W, H);
  drawTurkey(ctx, world, W / 2 - 30, 250, 1.6, { phase: 0, grounded: true, sliding: true, invuln: false });
  text(ctx, 'CAUGHT!', W / 2, 110, 'bold 72px Georgia, serif', '#ff6b5a', 'center', '#3a0d05');
  text(ctx, 'The farmer got you. Dinner is served...', W / 2, 168, '20px Georgia, serif', '#fff6e0', 'center', '#3a0d05');
  text(ctx, `SCORE  ${Math.floor(world.score)}      DISTANCE  ${Math.floor(world.distanceM)}m / ${GOAL_M}m`,
    W / 2, 330, 'bold 22px Georgia, serif', '#fff6e0', 'center', '#3a0d05');
  if (world.score >= world.best && world.score > 0) {
    text(ctx, 'NEW BEST SCORE!', W / 2, 368, 'bold 20px Georgia, serif', '#ffd23f', 'center', '#3a0d05');
  } else {
    text(ctx, `BEST  ${Math.floor(world.best)}`, W / 2, 368, '18px Georgia, serif', '#ffd9a3', 'center', '#3a0d05');
  }
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', W / 2, 430, 'bold 22px Georgia, serif', '#ffffff', 'center', '#3a0d05');
}

function drawWin(ctx, world) {
  ctx.fillStyle = 'rgba(10, 40, 10, 0.45)';
  ctx.fillRect(0, 0, W, H);
  drawTurkey(ctx, world, W / 2 - 30, 250, 1.6, { phase: world.time * 9, grounded: true, sliding: false, invuln: false });
  text(ctx, 'ESCAPED!', W / 2, 110, 'bold 72px Georgia, serif', '#8dff6b', 'center', '#0d3a05');
  text(ctx, 'You made it to the forest. No Thanksgiving dinner for you!', W / 2, 168, '20px Georgia, serif', '#fff6e0', 'center', '#0d3a05');
  text(ctx, `SCORE  ${Math.floor(world.score)}   (escape bonus +${world.winBonus})`,
    W / 2, 330, 'bold 22px Georgia, serif', '#fff6e0', 'center', '#0d3a05');
  text(ctx, `DISTANCE  ${Math.floor(world.distanceM)}m      LIVES LEFT  ${world.lives}`,
    W / 2, 364, '18px Georgia, serif', '#ffd9a3', 'center', '#0d3a05');
  if (world.score >= world.best && world.score > 0) {
    text(ctx, 'NEW BEST SCORE!', W / 2, 398, 'bold 20px Georgia, serif', '#ffd23f', 'center', '#0d3a05');
  }
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', W / 2, 450, 'bold 22px Georgia, serif', '#ffffff', 'center', '#0d3a05');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 10, 'bold 54px Georgia, serif', '#fff6e0', 'center', '#5a3413');
  text(ctx, 'Press P to keep running', W / 2, H / 2 + 36, '18px Georgia, serif', '#ffd9a3', 'center', '#5a3413');
}

// ---- Main render -----------------------------------------------------------

export function render(ctx, world) {
  ctx.save();
  if (world.shakeT > 0) {
    const s = world.shakeT * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawSky(ctx, world);
  drawBarn(ctx, world);
  drawGround(ctx, world);
  // Forest gate at the end of the run: drawn when close to the goal.
  if (world.distanceM > GOAL_M - 260) {
    const gateX = W - ((GOAL_M - world.distanceM) * 8) - 40;
    if (gateX > -80 && gateX < W + 40) {
      ctx.fillStyle = '#2e6b34';
      ctx.beginPath();
      ctx.moveTo(gateX, GROUND_Y);
      ctx.lineTo(gateX + 30, GROUND_Y - 150);
      ctx.lineTo(gateX + 70, GROUND_Y - 170);
      ctx.lineTo(gateX + 110, GROUND_Y - 150);
      ctx.lineTo(gateX + 140, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      if (gateX < W - 170) text(ctx, 'FOREST — FREEDOM!', gateX + 70, GROUND_Y - 185, 'bold 16px Georgia, serif', '#ffd23f', 'center', '#0d3a05');
    }
  }
  for (const p of world.pickups) drawPickup(ctx, world, p);
  for (const o of world.obstacles) drawObstacle(ctx, world, o);
  drawFarmer(ctx, world);
  // The player turkey is drawn during play only: the title screen has
  // its own mascot, and the end screens draw a large turkey of their own.
  if (world.screen === SCREENS.PLAY) {
    const t = world.turkey;
    drawTurkey(ctx, world, t.x, t.y, 1);
  }
  drawParticles(ctx, world);
  if (world.flashT > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${world.flashT * 1.2})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();

  if (world.screen === SCREENS.PLAY || world.screen === SCREENS.OVER || world.screen === SCREENS.WIN) {
    drawHUD(ctx, world);
  }
  if (world.screen === SCREENS.TITLE) drawTitle(ctx, world);
  if (world.screen === SCREENS.OVER) drawOver(ctx, world);
  if (world.screen === SCREENS.WIN) drawWin(ctx, world);
  if (world.paused && world.screen === SCREENS.PLAY) drawPaused(ctx);

  // Touch buttons (mouse/touch players).
  if (world.screen === SCREENS.PLAY && !world.paused) {
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = C.hudBg;
    roundRect(ctx, W - 118, H - 128, 104, 56, 12);
    ctx.fill();
    text(ctx, 'JUMP', W - 66, H - 99, 'bold 18px Georgia, serif', C.hudText, 'center');
    roundRect(ctx, 14, H - 128, 104, 56, 12);
    ctx.fill();
    text(ctx, 'SLIDE', 66, H - 99, 'bold 18px Georgia, serif', C.hudText, 'center');
    ctx.globalAlpha = 1;
  }
}

export { SCREENS };
