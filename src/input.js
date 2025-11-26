const keyMap = {
  ArrowUp: { type: 'MOVE', dir: 'up' },
  ArrowDown: { type: 'MOVE', dir: 'down' },
  ArrowLeft: { type: 'MOVE', dir: 'left' },
  ArrowRight: { type: 'MOVE', dir: 'right' },
  w: { type: 'MOVE', dir: 'up' },
  s: { type: 'MOVE', dir: 'down' },
  a: { type: 'MOVE', dir: 'left' },
  d: { type: 'MOVE', dir: 'right' },
  ' ': { type: 'ATTACK', dir: 'up' },
  Shift: { type: 'DASH', dir: 'up' },
  e: { type: 'LINE', dir: 'up' },
  q: { type: 'PHASE', target: null },
};

export function createInputBuffer() {
  return { current: null, lastDir: 'up', queuedAction: null };
}

export function bindInputHandlers(buffer, ui) {
  window.addEventListener('keydown', (e) => {
    if (ui.paused || ui.perkSelection || ui.title || ui.help) return;
    const action = keyMap[e.key];
    if (!action) return;
    e.preventDefault();
    queueAction(buffer, action);
  });
}

export function bindTouchControls(buffer) {
  const touch = document.getElementById('touch-controls');
  if (!touch) return;
  touch.querySelectorAll('button[data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => queueAction(buffer, { type: 'MOVE', dir: btn.dataset.dir }));
  });
  touch.querySelectorAll('button[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'attack') queueAction(buffer, { type: 'ATTACK', dir: buffer.lastDir });
      if (act === 'dash') queueAction(buffer, { type: 'DASH', dir: buffer.lastDir });
      if (act === 'line') queueAction(buffer, { type: 'LINE', dir: buffer.lastDir });
      if (act === 'phase') queueAction(buffer, { type: 'PHASE', target: { x: buffer.lastX || 4, y: buffer.lastY || 4 } });
    });
  });
}

export function queueAction(buffer, action) {
  if (action.dir) buffer.lastDir = action.dir;
  buffer.queuedAction = action;
}

export function consumeInput(buffer) {
  const action = buffer.queuedAction;
  buffer.queuedAction = null;
  return action || { type: 'IDLE' };
}
