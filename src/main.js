import { createInitialState, cloneState } from './core/state.js';
import { stepGame } from './core/stepGame.js';
import { createGameLoop } from './loop.js';
import { createInputBuffer, bindInputHandlers, consumeInput, bindTouchControls } from './input.js';
import { renderGrid } from './render/domRenderer.js';
import { renderUI, showScreen, renderPerkDraft } from './render/uiRenderer.js';
import { renderEffects } from './render/effects.js';
import { setupSounds, handleEvents as soundEvents, setVolume } from './sound/soundManager.js';
import { updateDebug } from './debug/debugOverlay.js';

const state = createInitialState();
let simState = cloneState(state);
const inputBuffer = createInputBuffer();
const loop = createGameLoop(update, renderFrame);

bindInputHandlers(inputBuffer, state.ui);
bindTouchControls(inputBuffer);
setupSounds(state.settings);
renderUI(simState, []);
renderGrid(simState, []);
if (volMaster) volMaster.value = state.settings.master;
if (volSfx) volSfx.value = state.settings.sfx;
if (volMusic) volMusic.value = state.settings.music;

function update(pendingInputs) {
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

// Screen buttons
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

btnStart.addEventListener('click', startRun);
btnSettings.addEventListener('click', () => togglePause(true));
btnHelp.addEventListener('click', () => showHelp(true));
btnResume.addEventListener('click', () => togglePause(false));
btnExit.addEventListener('click', backToTitle);
btnTitle.addEventListener('click', backToTitle);
btnRestart.addEventListener('click', startRun);
helpClose.addEventListener('click', () => showHelp(false));
perkConfirm.addEventListener('click', confirmPerk);
volMaster.addEventListener('input', (e) => setVolume('master', Number(e.target.value)));
volSfx.addEventListener('input', (e) => setVolume('sfx', Number(e.target.value)));
volMusic.addEventListener('input', (e) => setVolume('music', Number(e.target.value)));
toggleDebug.addEventListener('change', (e) => {
  simState.settings.debug = e.target.checked;
});
toggleShake.addEventListener('change', (e) => {
  simState.settings.shake = e.target.checked;
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && simState.ui.title) startRun();
  if ((e.key === 'Escape' || e.key === 'p') && !simState.ui.title) togglePause(!simState.ui.paused);
});

function startRun() {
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
