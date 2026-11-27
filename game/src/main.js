// Gobble Dash — entry point. Runs the fixed-step simulation, renders every
// frame, and wires the screens (title -> play -> caught / escaped).
// ?shot=start|play|end|win&seed=N stages a deterministic screenshot scene
// and sets window.__shotReady once it is painted.
import { W, H, STEP, SCREENS } from './config.js';
import { createWorld, resetWorld, step } from './world.js';
import { render } from './render.js';
import { createInput, attachInput, consumeEdges } from './input.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

// Best score survives across runs in this browser.
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem('gobble-dash-best') ?? '0', 10) || 0;
} catch {
  best = 0;
}

let world;
let shotMode = false;
if (shotName) {
  shotMode = true;
  const staged = stageShot(shotName, seed);
  world = staged.world;
  world.best = Math.max(best, world.best);
  // Pin the blink phase so the "press to run again" prompt is visible in
  // the still frame (simulation time accumulates in 1/60 steps, so its
  // exact value is floating-point noise).
  world.time = 2 * Math.floor(world.time / 2);
} else {
  world = createWorld(seed);
  world.best = best;
}

const input = createInput();
const hooks = {
  isPlaying: () => world.screen === SCREENS.PLAY && !world.paused,
  onPause: () => {
    if (world.screen === SCREENS.PLAY) {
      world.paused = !world.paused;
      sfx.click();
    }
  },
  onMute: () => {
    world.muted = toggleMute();
  },
};
attachInput(input, canvas, hooks);

function saveBest() {
  if (world.best <= best) return;
  best = world.best;
  try {
    window.localStorage.setItem('gobble-dash-best', String(Math.floor(best)));
  } catch {
    // Private mode etc: the score still shows for this session.
  }
}

function startRun() {
  ensureAudio();
  sfx.gobble();
  resetWorld(world, (Math.random() * 1e9) | 0);
  world.best = best;
  world.screen = SCREENS.PLAY;
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!world.paused) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      acc -= STEP;
      guard += 1;
      if (world.screen === SCREENS.TITLE) {
        step(world, STEP, { jumpPressed: false, slidePressed: false, left: false, right: false, down: false });
        if (input.anyPressed || input.jumpPressed) startRun();
      } else if (world.screen === SCREENS.PLAY) {
        const before = world.screen;
        step(world, STEP, input);
        if (before === SCREENS.PLAY && world.screen !== SCREENS.PLAY) saveBest();
      } else if (input.anyPressed || input.restartPressed) {
        startRun();
      }
      consumeEdges(input);
    }
    if (guard === 5) acc = 0;
  } else {
    consumeEdges(input);
  }
  render(ctx, world);
  if (shotMode) {
    window.__shotReady = true;
  } else {
    requestAnimationFrame(frame);
  }
}

if (shotMode) {
  render(ctx, world);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
