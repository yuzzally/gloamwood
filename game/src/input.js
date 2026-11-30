// Keyboard and mouse input: a live key set plus edge-triggered callbacks.
export function createInput(canvas, handlers) {
  const input = { keys: new Set(), click: null };
  const onKeyDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.keys.add(e.code);
      handlers.onKey?.(e.code);
    }
  };
  const onKeyUp = (e) => input.keys.delete(e.code);
  const onBlur = () => input.keys.clear();
  const onMouseDown = (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    input.click = { x: sx, y: sy };
    handlers.onClick?.(sx, sy);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  return input;
}
