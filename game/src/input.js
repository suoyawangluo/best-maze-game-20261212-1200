// Keyboard and mouse state. Movement keys are polled each frame so the
// lantern answers at once; action keys fire once per press.
export function createInput(canvas, handlers) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, inside: false };

  window.addEventListener("keydown", (event) => {
    const k = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      event.preventDefault();
    }
    if (!event.repeat) handlers.onAction(k);
    keys.add(k);
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.inside = true;
  });
  canvas.addEventListener("mouseleave", () => { mouse.inside = false; });
  canvas.addEventListener("mousedown", (event) => {
    event.preventDefault();
    handlers.onCanvasClick(mouse.x, mouse.y, event.button);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  return {
    mouse,
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has("a") || keys.has("arrowleft")) x -= 1;
      if (keys.has("d") || keys.has("arrowright")) x += 1;
      if (keys.has("w") || keys.has("arrowup")) y -= 1;
      if (keys.has("s") || keys.has("arrowdown")) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    dashing() {
      return keys.has("shift");
    },
  };
}
