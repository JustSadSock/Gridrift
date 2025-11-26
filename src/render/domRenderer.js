import { GRID_SIZE } from '../core/state.js';

const gridEl = document.getElementById('grid');
const effectsLayer = document.getElementById('effects-layer');

function ensureGrid() {
  if (gridEl.childElementCount === GRID_SIZE * GRID_SIZE) return;
  gridEl.innerHTML = '';
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    gridEl.appendChild(cell);
  }
}

function index(x, y) {
  return y * GRID_SIZE + x;
}

export function renderGrid(state, events = [], lerp = 0) {
  ensureGrid();
  const cells = gridEl.children;

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cellEl = cells[index(x, y)];
      cellEl.className = 'cell';
      const cell = state.layout[y][x];
      cellEl.dataset.type = cell.type;
      if (cell.type === 'wall') cellEl.classList.add('wall');
      if (cell.type === 'node') cellEl.classList.add('node');
      if (cell.type === 'hazard') cellEl.classList.add('hazard-seed');
    }
  }

  state.hazards.forEach((h) => {
    const cellEl = cells[index(h.x, h.y)];
    cellEl.classList.add('hazard');
    cellEl.dataset.hType = h.type;
  });

  state.enemies.forEach((e) => {
    const cellEl = cells[index(e.x, e.y)];
    cellEl.classList.add('enemy', e.kind);
    if (e.telegraph) cellEl.classList.add('windup');
  });

  state.players.forEach((p) => {
    const cellEl = cells[index(p.x, p.y)];
    cellEl.classList.add('player');
    if (p.status.some((s) => s.type === 'phased')) cellEl.classList.add('phased');
  });

  if (events) {
    events.forEach((ev) => {
      if (ev.type === 'hit') {
        const target = state.enemies.find((e) => e.id === ev.target);
        if (target) cells[index(target.x, target.y)].classList.add('flash');
      }
      if (ev.type === 'hit-player') {
        state.players.forEach((p) => cells[index(p.x, p.y)].classList.add('flash-player'));
      }
      if (ev.type === 'hazard-arm') {
        cells[index(ev.hazard.x, ev.hazard.y)].classList.add('hazard-arm');
      }
    });
  }

  gridEl.style.setProperty('--tick-progress', lerp);
}
