// World simulation for Gobble Dash: the turkey runs from the farm toward
// the forest gate 1500 m away while the farmer chases it. Fixed-step
// (STEP) simulation; rendering lives in render.js.
import {
  W, H, GROUND_Y, PX_PER_M, GOAL_M, STEP, TURKEY, PLAYER_SPEED,
  SCORE, FARMER, SCREENS,
} from './config.js';
import { mulberry32, range, pick, chance } from './rng.js';
import { sfx } from './audio.js';

export const EVENT_NONE = 0;

function makeTurkey() {
  return {
    x: TURKEY.x, y: GROUND_Y - TURKEY.h, vy: 0,
    grounded: true, jumps: 0, sliding: false, slideT: 0,
    invulnT: 0, runPhase: 0, stumbleT: 0, moveDir: 0,
  };
}

export function createWorld(seed) {
  const rng = mulberry32(seed >>> 0);
  const clouds = [];
  for (let i = 0; i < 7; i += 1) {
    clouds.push({ x: rng() * W, y: range(rng, 30, 150), s: range(rng, 0.6, 1.4), v: range(rng, 6, 16) });
  }
  const trees = [];
  for (let i = 0; i < 14; i += 1) {
    trees.push({ x: rng() * 1600, s: range(rng, 0.7, 1.3), kind: Math.floor(rng() * 3) });
  }
  return {
    seed, rng,
    screen: SCREENS.TITLE,
    time: 0, distanceM: 0, score: 0, lives: 3, best: 0,
    speed: PLAYER_SPEED.base, spawnT: 1.1, patternT: 0,
    farmerGap: FARMER.start, overReason: '', winBonus: 0,
    turkey: makeTurkey(),
    obstacles: [], pickups: [], particles: [], floaters: [],
    clouds, trees, bgX: 0, barnX: 700, leavesT: 0,
    shakeT: 0, flashT: 0, confettiT: 0, gobbleT: 0,
    muted: false, paused: false,
  };
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  // Keep the screen and best score across restarts.
  fresh.best = world.best;
  fresh.muted = world.muted;
  Object.assign(world, fresh);
  world.screen = SCREENS.PLAY;
}

function turkeyBox(world) {
  const t = world.turkey;
  const h = t.sliding ? TURKEY.slideH : TURKEY.h;
  return { x: t.x + 8, y: t.y + (TURKEY.h - h) + 6, w: TURKEY.w - 16, h: h - 8 };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnParticles(world, x, y, n, colors, kind, spread = 160) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x, y,
      vx: range(world.rng, -spread, spread * 0.4),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.5, 1.1), maxLife: 1.1,
      size: range(world.rng, 3, 7),
      color: pick(world.rng, colors),
      kind,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, life: 1, color });
}

function hitTurkey(world, amount, what) {
  const t = world.turkey;
  if (t.invulnT > 0 || world.screen !== SCREENS.PLAY) return;
  world.lives -= 1;
  world.farmerGap -= FARMER.hitCost;
  t.invulnT = 1.3;
  world.shakeT = 0.35;
  world.flashT = 0.25;
  spawnParticles(world, t.x + TURKEY.w / 2, t.y + 20, 14,
    ['#8a5a2e', '#d9a441', '#ffffff', '#b4762f'], 'feather');
  addFloater(world, t.x + 10, t.y - 14, what === 'knife' ? 'OUCH! -1' : 'STUMBLE! -1', '#ff5a3c');
  if (world.lives <= 0 || world.farmerGap <= 0) {
    endRun(world, 'caught');
  } else {
    sfx.hurt();
  }
}

function stumble(world) {
  const t = world.turkey;
  if (t.stumbleT > 0) return;
  t.stumbleT = 0.7;
  world.farmerGap -= FARMER.stumbleCost;
  world.shakeT = 0.2;
  addFloater(world, t.x + 10, t.y - 14, 'MUD! Farmer closes in', '#c98d4e');
  sfx.stumble();
  if (world.farmerGap <= 0) endRun(world, 'caught');
}

export function endRun(world, reason) {
  if (reason === 'caught') {
    world.screen = SCREENS.OVER;
    world.overReason = 'caught';
    sfx.caught();
    spawnParticles(world, world.turkey.x + 30, world.turkey.y + 20, 20,
      ['#8a5a2e', '#d9a441', '#ffffff'], 'feather', 220);
  } else {
    world.screen = SCREENS.WIN;
    world.overReason = 'escaped';
    world.winBonus = SCORE.winBonus + world.lives * SCORE.lifeBonus;
    world.score += world.winBonus;
    world.confettiT = 2.5;
    sfx.win();
  }
  if (world.score > world.best) world.best = world.score;
}

// ---- Spawning -------------------------------------------------------------

function spawnPattern(world) {
  const d = world.distanceM;
  const rng = world.rng;
  const x = W + 60;
  const tier = d < 120 ? 0 : d < 300 ? 1 : d < 600 ? 2 : 3;
  const roll = rng();
  if (tier === 0) {
    if (roll < 0.45) spawnFence(world, x);
    else if (roll < 0.75) spawnHay(world, x);
    else spawnCornArc(world, x, 3);
    return;
  }
  if (tier === 1) {
    if (roll < 0.25) spawnFence(world, x);
    else if (roll < 0.45) spawnHay(world, x);
    else if (roll < 0.6) { spawnFence(world, x); spawnFence(world, x + 280); }
    else if (roll < 0.78) spawnOven(world, x);
    else if (roll < 0.9) spawnPuddle(world, x);
    else spawnCornArc(world, x, 4);
    return;
  }
  if (tier === 2) {
    if (roll < 0.2) spawnFence(world, x);
    else if (roll < 0.35) spawnOven(world, x);
    else if (roll < 0.5) spawnKnifeDrop(world, x);
    else if (roll < 0.65) spawnSwinger(world, x);
    else if (roll < 0.78) { spawnHay(world, x); spawnFence(world, x + 280); }
    else if (roll < 0.9) spawnCornArc(world, x, 4);
    else spawnFeather(world, x);
    return;
  }
  if (roll < 0.18) spawnOven(world, x);
  else if (roll < 0.34) spawnKnifeDrop(world, x);
  else if (roll < 0.48) spawnSwinger(world, x);
  else if (roll < 0.6) { spawnFence(world, x); spawnKnifeDrop(world, x + 280); }
  else if (roll < 0.72) { spawnHay(world, x); spawnSwinger(world, x + 280); }
  else if (roll < 0.84) spawnCornArc(world, x, 5);
  else if (roll < 0.93) spawnFeather(world, x);
  else spawnHeart(world, x);
}

function spawnFence(world, x) {
  world.obstacles.push({ kind: 'fence', x, y: GROUND_Y - 62, w: 26, h: 62 });
}
function spawnHay(world, x) {
  world.obstacles.push({ kind: 'hay', x, y: GROUND_Y - 50, w: 66, h: 50 });
}
function spawnOven(world, x) {
  world.obstacles.push({ kind: 'oven', x, y: GROUND_Y - 96, w: 92, h: 96 });
}
function spawnPuddle(world, x) {
  world.obstacles.push({ kind: 'puddle', x, y: GROUND_Y - 10, w: 96, h: 10, used: false });
}
function spawnKnifeDrop(world, x) {
  const tx = Math.max(120, Math.min(W - 60, world.turkey.x + range(world.rng, -40, 90)));
  world.obstacles.push({
    kind: 'knife', x: tx, y: -90, w: 20, h: 74, vy: 0,
    state: 'warn', warnT: 0.55, stuckT: 0,
  });
}
function spawnSwinger(world, x) {
  // The blade's lowest swing point sits below a standing turkey's head
  // (top 404) but above a sliding turkey's head (top 428), so sliding
  // under it always works and standing under it never does.
  world.obstacles.push({
    kind: 'swinger', x, y: GROUND_Y - 150, w: 16, h: 150,
    angle: range(world.rng, -0.5, 0.5), angV: range(world.rng, 1.6, 2.2),
    len: 80,
  });
}
function spawnCornArc(world, x, n) {
  for (let i = 0; i < n; i += 1) {
    const cx = x + i * 44;
    const cy = GROUND_Y - 96 - Math.sin((i / (n - 1)) * Math.PI) * 66;
    world.pickups.push({ kind: 'corn', x: cx, y: cy, w: 26, h: 26, bob: world.rng() * 6 });
  }
}
function spawnFeather(world, x) {
  world.pickups.push({ kind: 'feather', x, y: GROUND_Y - 190, w: 30, h: 30, bob: 0 });
}
function spawnHeart(world, x) {
  world.pickups.push({ kind: 'heart', x, y: GROUND_Y - 150, w: 30, h: 28, bob: 0 });
}

// ---- Step -----------------------------------------------------------------

export function step(world, dt, input) {
  world.time += dt;
  const t = world.turkey;

  // Background always scrolls (also behind title / end screens).
  const scrollSpeed = world.screen === SCREENS.PLAY ? world.speed : 60;
  world.bgX += scrollSpeed * dt;
  for (const c of world.clouds) {
    c.x -= (c.v + scrollSpeed * 0.08) * dt;
    if (c.x < -120) { c.x = W + 40; c.y = range(world.rng, 30, 150); }
  }
  world.barnX -= scrollSpeed * 0.25 * dt;
  if (world.barnX < -320) world.barnX = W + range(world.rng, 200, 700);
  world.leavesT -= dt;
  if (world.leavesT <= 0) {
    world.leavesT = range(world.rng, 0.4, 1.4);
    world.particles.push({
      x: W + 10, y: range(world.rng, 40, 300),
      vx: range(world.rng, -120, -60), vy: range(world.rng, 20, 60),
      life: range(world.rng, 2, 4), maxLife: 4,
      size: range(world.rng, 4, 8), color: pick(world.rng, ['#d9a441', '#c96a2e', '#b4762f', '#e8b13a']),
      kind: 'leaf',
    });
  }

  // Particles and floaters always animate.
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'leaf') { p.vy += 12 * dt; p.x += Math.sin(world.time * 3 + p.size * 7) * 14 * dt; }
    if (p.kind === 'feather') p.vy += 500 * dt;
    if (p.kind === 'confetti') { p.vy += 260 * dt; p.vx *= 0.995; }
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < H + 20);
  for (const f of world.floaters) { f.life -= dt * 0.9; f.y -= 34 * dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.shakeT > 0) world.shakeT -= dt;
  if (world.flashT > 0) world.flashT -= dt;

  if (world.screen === SCREENS.WIN && world.confettiT > 0) {
    world.confettiT -= dt;
    if (world.rng() < 0.5) {
      world.particles.push({
        x: range(world.rng, 0, W), y: -10,
        vx: range(world.rng, -40, 40), vy: range(world.rng, 60, 160),
        life: range(world.rng, 1.5, 2.5), maxLife: 2.5,
        size: range(world.rng, 5, 9),
        color: pick(world.rng, ['#ff5a3c', '#ffd23f', '#5da24a', '#3f6fb5', '#e5484d']),
        kind: 'confetti',
      });
    }
  }

  if (world.screen === SCREENS.TITLE) {
    // Attract mode: the turkey jogs in place.
    t.runPhase += 9 * dt;
    world.gobbleT -= dt;
    if (world.gobbleT <= 0) { world.gobbleT = range(world.rng, 4, 8); sfx.gobble(); }
    return;
  }
  if (world.screen !== SCREENS.PLAY) return;

  // --- Play ---
  // Difficulty ramps with distance.
  world.speed = Math.min(
    PLAYER_SPEED.max,
    PLAYER_SPEED.base + world.distanceM * PLAYER_SPEED.ramp,
  );
  let speed = world.speed;
  if (t.stumbleT > 0) { t.stumbleT -= dt; speed *= 0.55; }
  if (t.invulnT > 0) t.invulnT -= dt;

  // Horizontal movement.
  const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  t.moveDir = move;
  t.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, t.x + move * 260 * dt));

  // Jump / double jump.
  if (input.jumpPressed) {
    if (t.grounded) {
      t.vy = -TURKEY.jumpV;
      t.grounded = false;
      t.jumps = 1;
      t.sliding = false;
      sfx.jump();
      spawnParticles(world, t.x + 30, GROUND_Y, 5, ['#c9a06a', '#8a5a2b'], 'dust', 90);
    } else if (t.jumps < 2) {
      t.vy = -TURKEY.jump2V;
      t.jumps = 2;
      sfx.doubleJump();
      spawnParticles(world, t.x + 30, t.y + TURKEY.h, 6, ['#ffffff', '#d9a441'], 'feather', 80);
    }
  }
  // Slide / fast fall.
  if (input.slidePressed && t.grounded) {
    t.sliding = true;
    t.slideT = 0.5;
    sfx.slide();
  }
  if (input.down && !t.grounded) t.vy = Math.max(t.vy, 950);
  if (t.sliding) {
    t.slideT -= dt;
    if (t.slideT <= 0) t.sliding = false;
  }

  // Vertical physics.
  t.vy += TURKEY.gravity * dt;
  t.y += t.vy * dt;
  if (t.y + TURKEY.h >= GROUND_Y) {
    if (!t.grounded && t.vy > 300) {
      spawnParticles(world, t.x + 30, GROUND_Y, 4, ['#c9a06a', '#8a5a2b'], 'dust', 70);
    }
    t.y = GROUND_Y - TURKEY.h;
    t.vy = 0;
    t.grounded = true;
    t.jumps = 0;
  } else {
    t.grounded = false;
  }
  t.runPhase += speed * dt * 0.055;

  // Distance, score, farmer gap.
  const meters = (speed * dt) / PX_PER_M;
  world.distanceM += meters;
  world.score += meters;
  world.farmerGap = Math.min(85, world.farmerGap + FARMER.recover * dt);
  if (world.distanceM >= GOAL_M) {
    endRun(world, 'escaped');
    return;
  }

  // Spawning. Intervals are real seconds, so consecutive obstacles are
  // always at least ~0.9 s apart — one full jump arc of room, even at
  // top speed. (An earlier time-scaled interval packed patterns too
  // tightly for a fair run.)
  world.spawnT -= dt;
  if (world.spawnT <= 0) {
    spawnPattern(world);
    const d = world.distanceM;
    world.spawnT = range(world.rng, 1.05, 1.5) * (d > 600 ? 0.85 : d > 300 ? 0.92 : 1);
    if (chance(world.rng, 0.3)) {
      // Bonus corn line between obstacles.
      const cx = W + range(world.rng, 120, 300);
      for (let i = 0; i < 3; i += 1) {
        world.pickups.push({ kind: 'corn', x: cx + i * 40, y: GROUND_Y - 60, w: 26, h: 26, bob: world.rng() * 6 });
      }
    }
    if (chance(world.rng, 0.06) && d > 350 && world.lives < 3) spawnHeart(world, W + 100);
  }

  // Move obstacles and pickups.
  const tb = turkeyBox(world);
  for (const o of world.obstacles) {
    if (o.kind === 'knife') {
      if (o.state === 'warn') {
        o.warnT -= dt;
        if (o.warnT <= 0) { o.state = 'falling'; sfx.knife(); }
      } else if (o.state === 'falling') {
        o.vy += 4200 * dt;
        o.y += o.vy * dt;
        if (o.y + o.h >= GROUND_Y) {
          o.y = GROUND_Y - o.h;
          o.state = 'stuck';
          o.stuckT = 0.9;
          spawnParticles(world, o.x + 10, GROUND_Y, 6, ['#c9a06a', '#8a5a2b'], 'dust', 100);
        }
      } else {
        o.stuckT -= dt;
      }
    } else if (o.kind === 'swinger') {
      o.angV += -Math.sin(o.angle) * 3.2 * dt * 2.2;
      o.angle += o.angV * dt;
      o.x -= speed * dt;
    } else {
      o.x -= speed * dt;
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80 && !(o.kind === 'knife' && o.state === 'stuck' && o.stuckT <= 0));

  for (const p of world.pickups) {
    p.x -= speed * dt;
    p.bob += dt;
  }
  world.pickups = world.pickups.filter((p) => p.x + p.w > -40);

  // Collisions.
  for (const o of world.obstacles) {
    if (o.kind === 'puddle') {
      if (!o.used && t.grounded && overlap(tb, { x: o.x + 6, y: o.y, w: o.w - 12, h: o.h })) {
        o.used = true;
        stumble(world);
      }
      continue;
    }
    if (o.kind === 'swinger') {
      const bx = o.x + Math.sin(o.angle) * o.len;
      const by = o.y + Math.cos(o.angle) * o.len;
      const blade = { x: bx - 8, y: by - 6, w: 30, h: 30 };
      if (overlap(tb, blade)) { hitTurkey(world, 1, 'knife'); }
      continue;
    }
    const box = { x: o.x + 5, y: o.y + 4, w: o.w - 10, h: o.h - 6 };
    if (o.kind === 'knife' && o.state === 'warn') continue;
    if (overlap(tb, box)) {
      hitTurkey(world, 1, o.kind);
      // Remove the thing that hit so it cannot hit twice.
      o.x = -9999;
    }
  }

  for (const p of world.pickups) {
    const bobY = Math.sin(p.bob * 3) * 4;
    const box = { x: p.x, y: p.y + bobY, w: p.w, h: p.h };
    if (overlap(tb, box)) {
      p.x = -9999;
      if (p.kind === 'corn') {
        world.score += SCORE.corn;
        world.farmerGap = Math.min(100, world.farmerGap + FARMER.cornGain);
        addFloater(world, p.x + 10, p.y - 10, '+10', '#ffd23f');
        sfx.corn();
      } else if (p.kind === 'feather') {
        world.score += SCORE.feather;
        addFloater(world, p.x + 10, p.y - 10, '+50 GOLDEN FEATHER!', '#ffd94a');
        spawnParticles(world, p.x + 15, p.y + 15, 10, ['#ffd94a', '#ffffff'], 'spark', 120);
        sfx.feather();
      } else if (p.kind === 'heart') {
        world.lives = Math.min(3, world.lives + 1);
        addFloater(world, p.x + 10, p.y - 10, '+1 LIFE', '#ff6b6b');
        sfx.heart();
      }
    }
  }
  world.pickups = world.pickups.filter((p) => p.x > -9990);
}

export { turkeyBox };
