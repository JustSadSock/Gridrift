import { TICK_MS } from './core/state.js';
import { stepGame } from './core/stepGame.js';

export function createGameLoop(updateFn, renderFn) {
  let lastTick = performance.now();
  let accumulator = 0;
  let running = false;
  let pendingInput = [];

  function tick(now) {
    if (!running) return;
    const delta = now - lastTick;
    lastTick = now;
    accumulator += delta;

    while (accumulator >= TICK_MS) {
      const { state, events } = updateFn(pendingInput);
      pendingInput = [];
      renderFn(state, events, 1);
      accumulator -= TICK_MS;
    }
    const lerp = accumulator / TICK_MS;
    renderFn(null, null, lerp);
    requestAnimationFrame(tick);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTick = performance.now();
      requestAnimationFrame(tick);
    },
    stop() {
      running = false;
    },
    queueInput(input) {
      pendingInput[0] = input;
    },
  };
}
