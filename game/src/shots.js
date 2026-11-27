// Deterministic screenshot scenes. Each scene plays the REAL rules forward
// from a fresh world with a fixed seed, steered by a simple autopilot, so
// the frame is what a short game really looks like and the same seed
// always gives the same frame.
//
//   ?shot=start  title screen over a jogging turkey
//   ?shot=play   mid-run, HUD visible, obstacles and the farmer in frame
//   ?shot=end    the turkey gets caught (short-reaction pilot)
//   ?shot=win    the turkey reaches the forest gate (staged near the goal)
import { W, GROUND_Y, STEP, TURKEY, SCREENS } from './config.js';
import { createWorld, resetWorld, step } from './world.js';

// The pilot jumps on TIME to impact, not distance: the jump arc is fixed,
// so the trigger is "the obstacle arrives in ~0.25 s". A good pilot times
// it per obstacle (wide hay bales need a later jump than thin fences;
// ovens need the double jump); a panicked one reacts at 0.08 s, too late
// to clear anything, and never takes a double jump.
const JUMP_AT = { fence: 0.25, hay: 0.14, oven: 0.35, puddle: 0.20 };

function knifeThreat(world) {
  const t = world.turkey;
  for (const o of world.obstacles) {
    if (o.kind !== 'knife') continue;
    if (o.state === 'warn' || o.state === 'falling') {
      if (o.x + o.w > t.x && o.x < t.x + TURKEY.w) return o;
    }
  }
  return null;
}

// Decide the pilot's input for this step. `skill` is 'good' or 'bad'.
// Sidestepping a falling knife and jumping an obstacle are combined in
// one input: an earlier version returned early on the knife and then
// jumped far too late for the fence arriving behind it.
export function autopilot(world, skill = 'good') {
  const t = world.turkey;
  const input = { jumpPressed: false, slidePressed: false, left: false, right: false, down: false };
  const threat = knifeThreat(world);
  if (threat) {
    // Sidestep out from under a falling knife.
    const centre = threat.x + threat.w / 2;
    const tc = t.x + TURKEY.w / 2;
    if (centre >= tc) input.left = true;
    else input.right = true;
  }
  // A swinger blade overhead beats any jump: slide under it (or stay
  // down) instead of jumping into it for the obstacle behind it.
  let swingerNear = null;
  for (const o of world.obstacles) {
    if (o.kind === 'swinger' && o.x > t.x - 40 && o.x < t.x + TURKEY.w + 260) swingerNear = o;
  }
  if (swingerNear) {
    if (t.grounded) input.slidePressed = true;
    return input;
  }
  // Nearest ground obstacle still ahead of the turkey (knives excluded:
  // they are dodged sideways, not jumped). An obstacle counts until its
  // REAR edge has passed the turkey: jumping straight up still clears
  // one that is already overlapping, so it must never be ignored early.
  let best = null;
  for (const o of world.obstacles) {
    if (o.kind === 'knife') continue;
    if (o.x + o.w < t.x + 10) continue;
    const dist = o.x - (t.x + TURKEY.w);
    if (!best || dist < best.dist) best = { o, dist };
  }
  if (!best) return input;
  const { o, dist } = best;
  const timeToHit = dist / world.speed;
  const late = skill === 'bad' ? 0.08 : (JUMP_AT[o.kind] ?? 0.25);
  if (o.kind === 'swinger') {
    if (timeToHit < (skill === 'bad' ? 0.08 : 0.30) && t.grounded) input.slidePressed = true;
    return input;
  }
  if (timeToHit < late && t.grounded) input.jumpPressed = true;
  // Double jump: ovens are too tall for one jump, and a second obstacle
  // arriving while still airborne needs the extra air time. Take it near
  // the top of the first jump (still rising slightly), not once already
  // falling — firing late leaves the turkey landing on the obstacle.
  if (skill === 'good' && !t.grounded && t.jumps === 1 && t.vy > -150 && timeToHit < 0.6) {
    input.jumpPressed = true;
  }
  return input;
}

function runFor(world, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREENS.PLAY) break;
    step(world, STEP, autopilot(world, skill));
  }
}

// Stage `world` into the named scene and return the screen to show.
export function stageShot(name, seed) {
  const world = createWorld(seed);
  world.best = 1240;
  if (name === 'play') {
    resetWorld(world, seed);
    runFor(world, 24, 'good');
    return { world, screen: world.screen };
  }
  if (name === 'end') {
    resetWorld(world, seed);
    // Panicked pilot: reacts late, so the farmer eventually catches it.
    const limit = 240;
    for (let s = 0; s < limit / STEP; s += 1) {
      if (world.screen !== SCREENS.PLAY) break;
      step(world, STEP, autopilot(world, 'bad'));
    }
    if (world.screen === SCREENS.PLAY) {
      // Fallback: force the caught ending (farmer closes in).
      world.farmerGap = 0;
      world.lives = 0;
      world.screen = SCREENS.OVER;
      world.overReason = 'caught';
    }
    return { world, screen: world.screen };
  }
  if (name === 'win') {
    resetWorld(world, seed);
    world.distanceM = 1472;
    world.score = 1480;
    runFor(world, 12, 'good');
    if (world.screen === SCREENS.PLAY) {
      world.distanceM = 1500;
      world.screen = SCREENS.WIN;
      world.overReason = 'escaped';
      world.winBonus = 500 + world.lives * 100;
      world.score += world.winBonus;
      world.confettiT = 2.5;
      if (world.score > world.best) world.best = world.score;
    }
    // A few confetti frames for the shot.
    for (let i = 0; i < 30; i += 1) step(world, STEP, { jumpPressed: false, slidePressed: false, left: false, right: false, down: false });
    return { world, screen: world.screen };
  }
  // Default: title screen over a jogging turkey.
  for (let i = 0; i < 5 / STEP; i += 1) step(world, STEP, { jumpPressed: false, slidePressed: false, left: false, right: false, down: false });
  return { world, screen: SCREENS.TITLE };
}

export { W };
