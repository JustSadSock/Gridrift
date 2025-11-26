import { perkPool } from '../core/perks.js';

const hudEl = document.getElementById('hud');
const waveText = document.getElementById('wave-text');
const scoreText = document.getElementById('score-text');
const hpBar = document.getElementById('hp-bar');
const hpText = document.getElementById('hp-text');
const energyBar = document.getElementById('energy-bar');
const energyText = document.getElementById('energy-text');
const tickProgress = document.getElementById('tick-progress');
const queuedAction = document.getElementById('queued-action');
const perkIcons = document.getElementById('perk-icons');
const titleScreen = document.getElementById('title-screen');
const gridWrapper = document.getElementById('grid-wrapper');
const perkPanel = document.getElementById('perk-panel');
const pauseScreen = document.getElementById('pause-screen');
const helpScreen = document.getElementById('help-screen');
const gameOver = document.getElementById('game-over');
const gameOverDetails = document.getElementById('game-over-details');
const touchControls = document.getElementById('touch-controls');
const perkOptions = document.getElementById('perk-options');

export function renderUI(state, events = [], lerp = 0) {
  titleScreen.classList.toggle('visible', state.ui.title);
  gridWrapper.classList.toggle('hidden', state.ui.title);
  hudEl.classList.toggle('hidden', state.ui.title);
  perkPanel.classList.toggle('hidden', !state.ui.perkSelection);
  pauseScreen.classList.toggle('hidden', !state.ui.paused);
  helpScreen.classList.toggle('hidden', !state.ui.help);
  gameOver.classList.toggle('hidden', !state.ui.gameOver);
  touchControls.classList.toggle('hidden', window.innerWidth > 900);

  if (state.players[0]) {
    const p = state.players[0];
    const hpPct = (p.hp / p.maxHp) * 100;
    hpBar.style.width = `${hpPct}%`;
    hpText.textContent = `${Math.max(0, p.hp.toFixed(0))} / ${p.maxHp}`;
    const enPct = (p.energy / p.maxEnergy) * 100;
    energyBar.style.width = `${enPct}%`;
    energyText.textContent = `${p.energy.toFixed(1)} / ${p.maxEnergy}`;
    waveText.textContent = state.wave;
    scoreText.textContent = p.score;
    if (tickProgress) tickProgress.style.transform = `scaleX(${Math.min(1, lerp || 0)})`;
    if (queuedAction) {
      const q = state.ui.queuedAction;
      queuedAction.textContent = q ? q.type.toLowerCase() : '--';
    }
    perkIcons.innerHTML = '';
    p.perks.forEach((perk) => {
      const div = document.createElement('div');
      div.className = 'perk-icon';
      div.title = perk.name || perk.id;
      perkIcons.appendChild(div);
    });
  }

  if (state.ui.perkSelection) renderPerkDraft(state);

  if (state.ui.gameOver) {
    gameOverDetails.innerHTML = `
      <div class="stat-line">Wave ${state.wave - 1}</div>
      <div class="stat-line">Score ${state.players[0]?.score || 0}</div>
      <div class="stat-line">Damage Taken ${state.summary.damageTaken}</div>
      <div class="stat-line">Perks ${state.summary.perksChosen.join(', ')}</div>`;
  }
}

export function renderPerkDraft(state) {
  perkOptions.innerHTML = '';
  state.perkDraft.forEach((perk, idx) => {
    const card = document.createElement('div');
    card.className = 'perk-card';
    card.dataset.index = idx;
    card.innerHTML = `<div class="perk-name">${perk.name}</div><div class="perk-desc">${perk.desc}</div><div class="perk-tags">${perk.tags.join(', ')}</div>`;
    card.addEventListener('click', () => {
      document.querySelectorAll('.perk-card').forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
    });
    perkOptions.appendChild(card);
  });
  if (perkOptions.firstChild) perkOptions.firstChild.classList.add('selected');
}

export function showScreen(id) {
  document.querySelectorAll('.screen, .modal').forEach((el) => el.classList.add('hidden'));
  const target = document.getElementById(id);
  if (target) target.classList.remove('hidden');
}
