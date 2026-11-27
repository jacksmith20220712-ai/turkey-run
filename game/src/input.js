// Keyboard and mouse input. The game reads edges, not held keys: each
// press of jump or hide is one action, so holding Space cannot flap forever.
// The handlers hand the game a small queue of actions; main.js drains it
// once per frame.

export function makeInput(canvas, hooks) {
  const queue = [];
  let downHeld = false;

  function push(action) {
    queue.push(action);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      push({ type: 'jump' });
      hooks.onFirstGesture();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      event.preventDefault();
      downHeld = true;
      push({ type: 'hide' });
      hooks.onFirstGesture();
    } else if (code === 'KeyP' || code === 'Escape') {
      push({ type: 'pause' });
    } else if (code === 'KeyR') {
      push({ type: 'restart' });
    } else if (code === 'Enter') {
      push({ type: 'confirm' });
    } else if (code === 'KeyM') {
      push({ type: 'mute' });
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    if (code === 'ArrowDown' || code === 'KeyS') downHeld = false;
  }

  function onPointerDown(event) {
    event.preventDefault();
    hooks.onFirstGesture();
    push({ type: 'tap', x: event.clientX, y: event.clientY });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Drain the actions queued since the last frame. */
    drain() {
      const actions = queue.splice(0, queue.length);
      return actions;
    },
    get downHeld() {
      return downHeld;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
