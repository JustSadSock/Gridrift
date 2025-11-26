import { Actions } from './core/state.js';

export function createInputSystem() {
  const state = { intent: {}, listeners: [] };
  const keyMap = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
  };
  function setIntent(partial) {
    state.intent = { ...state.intent, ...partial };
    state.listeners.forEach((fn) => fn(state.intent));
  }
  function clearTemporal() {
    state.intent = { dir: state.intent.dir };
  }
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.key]) { setIntent({ dir: keyMap[e.key] }); }
    if (e.key === ' ') setIntent({ attack: true });
    if (e.key === 'Shift') setIntent({ dash: true });
    if (e.key === 'e' || e.key === 'E') setIntent({ line: true });
    if (e.key === 'q' || e.key === 'Q') setIntent({ phase: true });
  });
  window.addEventListener('keyup', () => clearTemporal());
  return {
    poll() {
      const intent = state.intent;
      clearTemporal();
      return intent;
    },
    onChange(fn) { state.listeners.push(fn); },
    inject(action) { setIntent(action); },
  };
}

export function bindTouchControls(input) {
  const dpad = document.querySelectorAll('#touch-controls [data-dir]');
  dpad.forEach((btn) => btn.addEventListener('click', () => input.inject({ dir: btn.dataset.dir })));
  const acts = document.querySelectorAll('#touch-controls [data-act]');
  acts.forEach((btn) => btn.addEventListener('click', () => {
    const act = btn.dataset.act;
    if (act === 'attack') input.inject({ attack: true });
    if (act === 'dash') input.inject({ dash: true });
    if (act === 'line') input.inject({ line: true });
    if (act === 'phase') input.inject({ phase: true });
  }));
}
