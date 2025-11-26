import { GRID_SIZE, cellAt } from '../core/state.js';

const gridEl = document.getElementById('grid');
const effectsLayer = document.getElementById('effects-layer');

export function renderGrid(state) {
  if (!gridEl) return;
  if (!gridEl.dataset.ready) buildGrid();
  renderCells(state);
  renderEntities(state);
  renderProjectiles(state);
}

function buildGrid() {
  gridEl.innerHTML = '';
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.x = x; cell.dataset.y = y;
      gridEl.appendChild(cell);
    }
  }
  gridEl.dataset.ready = '1';
}

function renderCells(state) {
  const cells = gridEl.children;
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const x = i % GRID_SIZE;
    const y = Math.floor(i / GRID_SIZE);
    const info = cellAt(state, x, y);
    cell.className = 'cell ' + info.type + (info.active === false ? ' inactive' : '');
    if (state.hazards.some((h) => h.x === x && h.y === y && h.until > state.tick)) {
      cell.classList.add('hazard');
    }
  }
}

function renderEntities(state) {
  const existing = gridEl.querySelectorAll('.entity');
  existing.forEach((el) => el.remove());
  const player = state.players[0];
  const pEl = document.createElement('div');
  pEl.className = 'entity player';
  pEl.style.transform = `translate(${player.x * 62}px, ${player.y * 62}px)`;
  pEl.innerHTML = '<div class="glyph">☒</div>';
  gridEl.appendChild(pEl);

  state.enemies.forEach((e) => {
    const el = document.createElement('div');
    el.className = `entity enemy ${e.kind}`;
    el.style.transform = `translate(${e.x * 62}px, ${e.y * 62}px)`;
    const glyph = e.kind === 'shooter' ? '⌖' : e.kind === 'controller' ? '✛' : '▣';
    el.innerHTML = `<div class="glyph">${glyph}</div>`;
    gridEl.appendChild(el);
  });
}

function renderProjectiles(state) {
  const existing = gridEl.querySelectorAll('.projectile');
  existing.forEach((el) => el.remove());
  state.projectiles.forEach((p) => {
    const el = document.createElement('div');
    el.className = 'projectile';
    el.style.transform = `translate(${p.x * 62}px, ${p.y * 62}px)`;
    gridEl.appendChild(el);
  });
}

export function flashCell(x, y, type = 'hit') {
  const el = document.createElement('div');
  el.className = 'effect-flash ' + type;
  el.style.transform = `translate(${x * 62}px, ${y * 62}px)`;
  effectsLayer.appendChild(el);
  setTimeout(() => el.remove(), 300);
}
