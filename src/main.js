import { createInitialState, cloneState } from './core/state.js';
import { stepGame } from './core/stepGame.js';
import { createGameLoop } from './loop.js';
import { createInputBuffer, bindInputHandlers, consumeInput, bindTouchControls } from './input.js';
import { renderGrid } from './render/domRenderer.js';
import { renderUI } from './render/uiRenderer.js';
import { renderEffects } from './render/effects.js';
import { setupSounds, handleEvents as soundEvents, setVolume } from './sound/soundManager.js';
import { updateDebug } from './debug/debugOverlay.js';

// Screen buttons and UI hooks
const btnStart = document.getElementById('btn-start');
const btnSettings = document.getElementById('btn-settings');
const btnHelp = document.getElementById('btn-help');
const btnResume = document.getElementById('btn-resume');
const btnExit = document.getElementById('btn-exit');
const btnTitle = document.getElementById('btn-title');
const btnRestart = document.getElementById('btn-restart');
const helpClose = document.getElementById('help-close');
const perkConfirm = document.getElementById('perk-confirm');
const volMaster = document.getElementById('vol-master');
const volSfx = document.getElementById('vol-sfx');
const volMusic = document.getElementById('vol-music');
const toggleShake = document.getElementById('toggle-shake');
const toggleDebug = document.getElementById('toggle-debug');

const state = createInitialState();
let simState = cloneState(state);
const inputBuffer = createInputBuffer();
const loop = createGameLoop(update, renderFrame);
let soundBooted = false;

bindInputHandlers(inputBuffer, state.ui);
bindTouchControls(inputBuffer);
renderUI(simState, []);
renderGrid(simState, []);

if (volMaster) volMaster.value = state.settings.master;
if (volSfx) volSfx.value = state.settings.sfx;
if (volMusic) volMusic.value = state.settings.music;

function update(pendingInputs) {
  const buffered = pendingInputs[0] || inputBuffer.queuedAction;
  simState.ui.queuedAction = buffered;
  const action = pendingInputs[0] || consumeInput(inputBuffer);
  const { state: next, events } = stepGame(simState, [action]);
  simState = next;
  soundEvents(events, simState.settings);
  return { state: simState, events };
}

function renderFrame(currentState, events, lerp) {
  if (currentState) {
    renderGrid(currentState, events, lerp);
    renderUI(currentState, events, lerp);
    renderEffects(currentState, events, lerp);
    updateDebug(currentState, events);
  } else {
    renderUI(simState, [], lerp);
  }
}

if (btnStart) btnStart.addEventListener('click', startRun);
if (btnSettings) btnSettings.addEventListener('click', () => togglePause(true));
if (btnHelp) btnHelp.addEventListener('click', () => showHelp(true));
if (btnResume) btnResume.addEventListener('click', () => togglePause(false));
if (btnExit) btnExit.addEventListener('click', backToTitle);
if (btnTitle) btnTitle.addEventListener('click', backToTitle);
if (btnRestart) btnRestart.addEventListener('click', startRun);
if (helpClose) helpClose.addEventListener('click', () => showHelp(false));
if (perkConfirm) perkConfirm.addEventListener('click', confirmPerk);
if (volMaster) volMaster.addEventListener('input', (e) => setVolume('master', Number(e.target.value)));
if (volSfx) volSfx.addEventListener('input', (e) => setVolume('sfx', Number(e.target.value)));
if (volMusic) volMusic.addEventListener('input', (e) => setVolume('music', Number(e.target.value)));
if (toggleDebug) toggleDebug.addEventListener('change', (e) => {
  simState.settings.debug = e.target.checked;
});
if (toggleShake) toggleShake.addEventListener('change', (e) => {
  simState.settings.shake = e.target.checked;
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && simState.ui.title) startRun();
  if ((e.key === 'Escape' || e.key === 'p') && !simState.ui.title) togglePause(!simState.ui.paused);
});

function startRun() {
  if (!soundBooted) {
    setupSounds(simState.settings);
    soundBooted = true;
  }
  Object.assign(state, createInitialState());
  simState = cloneState(state);
  simState.ui.title = false;
  simState.ui.gameOver = false;
  renderUI(simState, []);
  renderGrid(simState, []);
  loop.start();
}

function togglePause(paused) {
  simState.ui.paused = paused;
  renderUI(simState, []);
}

function showHelp(open) {
  simState.ui.help = open;
  renderUI(simState, []);
}

function backToTitle() {
  simState = createInitialState();
  renderUI(simState, []);
  renderGrid(simState, []);
}

function confirmPerk() {
  if (!simState.ui.perkSelection) return;
  const selected = document.querySelector('.perk-card.selected');
  const idx = selected ? Number(selected.dataset.index) : 0;
  const perk = simState.perkDraft[idx];
  if (perk) {
    perk.apply(simState.players[0]);
    simState.players[0].perks.push({ id: perk.id, name: perk.name });
    simState.summary.perksChosen.push(perk.id);
    simState.ui.perkSelection = false;
    simState.perkDraft = [];
    // start next wave
    simState.enemies.push(...[]);
  }
  renderUI(simState, []);
}
