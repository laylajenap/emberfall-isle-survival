// Emberfall Isle — input. One job: keyboard and mouse state for the game loop,
// plus one queued click per frame for the main loop to act on.
export function createInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    mouse: { sx: 0, sy: 0, wx: 0, wy: 0 },
    clicked: null, // {sx, sy} consumed by the main loop each frame
    keyPressed: null, // single key code consumed by the main loop each frame
  };

  const KEYMAP = {
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
  };

  window.addEventListener('keydown', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) { input[dir] = true; e.preventDefault(); }
    if (!e.repeat) input.keyPressed = e.code;
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.sx = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.sy = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * 1280;
    const sy = ((e.clientY - r.top) / r.height) * 720;
    input.mouse.sx = sx; input.mouse.sy = sy;
    input.clicked = { sx, sy };
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
  });
  return input;
}
