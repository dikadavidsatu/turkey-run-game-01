// Keyboard + mouse input for Gobble Dash. Edge-triggered actions
// (jump / slide) are consumed once per press; held keys are polled.
export function createInput() {
  return {
    left: false, right: false, down: false,
    jumpPressed: false, slidePressed: false,
    anyPressed: false, // any key / click (used to start / restart)
    restartPressed: false,
  };
}

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function attachInput(input, canvas, hooks) {
  function onKeyDown(e) {
    if (e.repeat) return;
    if (JUMP_KEYS.has(e.code)) {
      input.jumpPressed = true;
      input.anyPressed = true;
      e.preventDefault();
    } else if (SLIDE_KEYS.has(e.code)) {
      input.slidePressed = true;
      input.down = true;
      e.preventDefault();
    } else if (LEFT_KEYS.has(e.code)) {
      input.left = true;
      e.preventDefault();
    } else if (RIGHT_KEYS.has(e.code)) {
      input.right = true;
      e.preventDefault();
    } else if (e.code === 'KeyR') {
      input.restartPressed = true;
      input.anyPressed = true;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      hooks.onPause();
    } else if (e.code === 'KeyM') {
      hooks.onMute();
    }
  }
  function onKeyUp(e) {
    if (SLIDE_KEYS.has(e.code)) input.down = false;
    else if (LEFT_KEYS.has(e.code)) input.left = false;
    else if (RIGHT_KEYS.has(e.code)) input.right = false;
  }
  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.anyPressed = true;
    // On-screen buttons during play.
    if (hooks.isPlaying()) {
      if (x > canvas.width - 118 && y > canvas.height - 128) { input.jumpPressed = true; return; }
      if (x < 118 && y > canvas.height - 128) { input.slidePressed = true; input.down = true; setTimeout(() => { input.down = false; }, 450); return; }
    }
    input.jumpPressed = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}

// Consume the edge-triggered flags after one simulation step.
export function consumeEdges(input) {
  input.jumpPressed = false;
  input.slidePressed = false;
  input.anyPressed = false;
  input.restartPressed = false;
}
