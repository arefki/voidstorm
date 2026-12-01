// Keyboard + mouse, kept as plain state the world reads each step. Keys are tracked by
// code (so WASD and arrows both work); mouse position steers the ship when the mouse
// moves; pressing Space, Enter or a mouse button fires. Edge presses (a key going down
// once) are consumed by the menus, so a held key never double-triggers a screen change.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    mousePressed: false,
    usingMouse: false,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.usingMouse = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    input.mouseDown = true;
    input.mousePressed = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.usingMouse = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  return input;
}

/** True while any of the codes is held down. */
export function keyDown(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

/** True only on the step the key went down; consumes it so menus see it once. */
export function keyPressed(input, ...codes) {
  for (const code of codes) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
  }
  return false;
}

/** True only on the step the mouse button went down; consumes it. */
export function mousePressed(input) {
  const pressed = input.mousePressed;
  input.mousePressed = false;
  return pressed;
}

/** Call at the end of every step so stale edge presses never leak into the next one. */
export function endStepInput(input) {
  input.pressed.clear();
  input.mousePressed = false;
}
