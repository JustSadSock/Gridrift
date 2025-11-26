// Game loop handling logic ticks separate from animation frames
import { stepGame, startWave, choosePerk } from './core/stepGame.js';
import { createInitialState } from './core/state.js';
import { renderGrid } from './render/domRenderer.js';
import { renderUI, showCue } from './render/uiRenderer.js';
import { playEffect } from './sound/soundManager.js';
import { updateEffects } from './render/effects.js';
import { updateDebug } from './debug/debugOverlay.js';

export function createLoop(input) {
  let state = createInitialState();
  let lastTick = performance.now();
  const tickInterval = 250; // ms

  function reset() {
    state = createInitialState();
    renderUI(state);
    renderGrid(state);
  }

  function tick() {
    const now = performance.now();
    if (state.ui.paused || state.ui.title || state.ui.perkSelection || state.ui.gameOver) {
      lastTick = now;
    }
    if (now - lastTick >= tickInterval && !state.ui.paused && !state.ui.title) {
      const intent = input.poll();
      state.lastInput = intent;
      state = stepGame(state, [intent]);
      renderGrid(state);
      renderUI(state);
      updateEffects(state);
      updateDebug(state);
      lastTick = now;
    }
    requestAnimationFrame(tick);
  }

  function start() {
    state.ui.title = false;
    state.ui.paused = false;
    startWave(state);
    renderGrid(state);
    renderUI(state);
    showCue('Wave ' + state.wave);
    playEffect('waveStart');
  }

  function restart() {
    reset();
    start();
  }

  function choose(perkId) {
    choosePerk(state, perkId);
    playEffect('perk');
    renderUI(state);
    renderGrid(state);
    showCue('Wave ' + state.wave);
  }

  function togglePause() {
    state.ui.paused = !state.ui.paused;
    renderUI(state);
  }

  function openTitle() {
    state.ui = { ...state.ui, title: true, gameOver: false, perkSelection: false, paused: true };
    renderUI(state);
  }

  return { tick, start, restart, choose, togglePause, openTitle, getState: () => state };
}
