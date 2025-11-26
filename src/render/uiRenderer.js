import { PERK_POOL } from '../core/perks.js';
import { flashCell } from './domRenderer.js';

const hud = document.getElementById('hud');
const hpBar = document.getElementById('hp-bar');
const hpText = document.getElementById('hp-text');
const energyBar = document.getElementById('energy-bar');
const energyText = document.getElementById('energy-text');
const waveText = document.getElementById('wave-text');
const scoreText = document.getElementById('score-text');
const perkIcons = document.getElementById('perk-icons');
const perkPanel = document.getElementById('perk-panel');
const perkOptions = document.getElementById('perk-options');
const titleScreen = document.getElementById('title-screen');
const gridWrapper = document.getElementById('grid-wrapper');
const gameOver = document.getElementById('game-over');
const gameOverDetails = document.getElementById('game-over-details');
const pauseScreen = document.getElementById('pause-screen');
const touchControls = document.getElementById('touch-controls');

export function renderUI(state) {
  hud.classList.toggle('hidden', state.ui.title);
  gridWrapper.classList.toggle('hidden', state.ui.title);
  titleScreen.classList.toggle('hidden', !state.ui.title);
  if (!state.ui.title) {
    const player = state.players[0];
    hpBar.style.width = `${(player.hp / player.maxHp) * 100}%`;
    hpText.textContent = `${Math.max(0, player.hp.toFixed(0))} / ${player.maxHp}`;
    energyBar.style.width = `${(player.energy / player.maxEnergy) * 100}%`;
    energyText.textContent = `${player.energy.toFixed(1)} / ${player.maxEnergy}`;
    waveText.textContent = state.wave;
    scoreText.textContent = player.score;
    perkIcons.innerHTML = '';
    player.perks.forEach((p) => {
      const icon = document.createElement('div');
      icon.className = 'perk-icon';
      icon.title = p.name || p.id;
      icon.textContent = p.name ? p.name[0] : '?';
      perkIcons.appendChild(icon);
    });
  }
  perkPanel.classList.toggle('hidden', !state.ui.perkSelection);
  if (state.ui.perkSelection) {
    perkOptions.innerHTML = '';
    state.perkDraft.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'perk-card';
      card.dataset.id = p.id;
      card.innerHTML = `<div class="icon">${p.name[0]}</div><h4>${p.name}</h4><p>${p.desc}</p>`;
      perkOptions.appendChild(card);
    });
  }
  gameOver.classList.toggle('hidden', !state.ui.gameOver);
  if (state.ui.gameOver) {
    const player = state.players[0];
    gameOverDetails.innerHTML = `<div>Wave: ${state.wave}</div><div>Score: ${player.score}</div><div>Perks: ${player.perks.map((p) => p.name).join(', ')}</div>`;
  }
  pauseScreen.classList.toggle('hidden', !state.ui.paused || state.ui.perkSelection || state.ui.gameOver || state.ui.title);
  if (window.matchMedia('(max-width: 800px)').matches) {
    touchControls.classList.remove('hidden');
  } else {
    touchControls.classList.add('hidden');
  }
}

export function bindPerkSelection(onSelect) {
  perkOptions.addEventListener('click', (e) => {
    const card = e.target.closest('.perk-card');
    if (!card) return;
    const id = card.dataset.id;
    perkOptions.querySelectorAll('.perk-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    card.dataset.selected = '1';
  });
  document.getElementById('perk-confirm').addEventListener('click', () => {
    const selected = perkOptions.querySelector('.perk-card.selected');
    if (!selected) return;
    onSelect(selected.dataset.id);
  });
}

export function bindTitleButtons(actions) {
  document.getElementById('btn-start').addEventListener('click', actions.start);
  document.getElementById('btn-settings').addEventListener('click', () => actions.pause(true));
  document.getElementById('btn-help').addEventListener('click', actions.help);
  document.getElementById('btn-resume').addEventListener('click', actions.resume);
  document.getElementById('btn-exit').addEventListener('click', actions.title);
  document.getElementById('help-close').addEventListener('click', actions.closeHelp);
  document.getElementById('btn-title').addEventListener('click', actions.title);
  document.getElementById('btn-restart').addEventListener('click', actions.restart);
  document.getElementById('btn-start').addEventListener('click', () => gridWrapper.scrollIntoView({ behavior: 'smooth' }));
}

export function showCue(text) {
  const cue = document.createElement('div');
  cue.className = 'cue';
  cue.textContent = text;
  document.body.appendChild(cue);
  setTimeout(() => cue.remove(), 800);
}
