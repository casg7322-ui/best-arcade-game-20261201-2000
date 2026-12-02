// Keyboard and mouse input for EMBERWARD. Tracks held keys, the mouse position
// in canvas coordinates, and one-shot presses (pause, mute, restart, start)
// that the main loop drains each frame.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, down: false, rightDown: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; mouse.rightDown = false; });

  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event);
    if (event.button === 0) mouse.down = true;
    if (event.button === 2) { mouse.rightDown = true; pressed.add('MouseRight'); }
    pressed.add('MouseClick');
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.down = false;
    if (event.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function axis() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y };
  }

  return {
    // Continuous control state read by the world each step.
    control() {
      const move = axis();
      return {
        moveX: move.x,
        moveY: move.y,
        aimX: mouse.x,
        aimY: mouse.y,
        fire: mouse.down || keys.has('Space'),
        dash: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        nova: pressed.has('KeyE') || pressed.has('MouseRight'),
      };
    },
    // One-shot presses, consumed by the caller.
    consume(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    clearPressed() { pressed.clear(); },
    mouse,
  };
}
