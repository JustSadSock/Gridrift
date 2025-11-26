// State definitions and helpers for Gridrift: Tick Tactics
// Data-only structures so simulation can run headless or be recorded/replayed.

export const GRID_SIZE = 9;
export const TICK_MS = 250;
export const MAX_LOG = 80;

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const HAZARD_TYPES = {
  pulse: 'pulse',
  slow: 'slow',
  phase: 'phase',
};

export const STATUS_TYPES = {
  phased: 'phased',
  shield: 'shield',
};

export function createLayout() {
  // 9x9 handcrafted layout. w=wall, h=pulse hazard, n=node buff, s=slow field seed
  const layout = [];
  const template = [
    'wwwwwwwww',
    'w..h...sw',
    'w.w.w.w.w',
    'w.n...n.w',
    'w...w...w',
    'w.n...n.w',
    'w.w.h.w.w',
    'w.s.h..tw',
    'wwwwwwwww',
  ];
  template.forEach((row, y) => {
    const cells = [];
    row.split('').forEach((ch, x) => {
      let type = 'empty';
      let hazardCycle = 0;
      let hazardSeed = null;
      if (ch === 'w') type = 'wall';
      if (ch === 'h') {
        type = 'hazard';
        hazardCycle = (x + y) % 4;
        hazardSeed = HAZARD_TYPES.pulse;
      }
      if (ch === 'n') type = 'node';
      if (ch === 's') {
        type = 'hazard';
        hazardCycle = (x * 2 + y) % 5;
        hazardSeed = HAZARD_TYPES.slow;
      }
      if (ch === 't') {
        type = 'hazard';
        hazardCycle = 0;
        hazardSeed = HAZARD_TYPES.phase;
      }
      cells.push({ type, hazardCycle, active: true, hazardSeed });
    });
    layout.push(cells);
  });
  return layout;
}

export function createPlayer() {
  return {
    id: 'player',
    x: 4,
    y: 4,
    hp: 12,
    maxHp: 12,
    energy: 3,
    maxEnergy: 3,
    speed: 1,
    score: 0,
    facing: 'up',
    perks: [],
    cooldowns: { dash: 0, line: 0, phase: 0, attack: 0 },
    shield: 0,
    status: [],
    queued: null,
  };
}

export function createInitialState() {
  return {
    tick: 0,
    gridSize: GRID_SIZE,
    layout: createLayout(),
    players: [createPlayer()],
    enemies: [],
    projectiles: [],
    hazards: [],
    effects: [],
    wave: 0,
    rngSeed: Date.now() % 2147483647,
    pendingPerkChoices: [],
    perkDraft: [],
    ui: { paused: false, perkSelection: false, title: true, help: false, gameOver: false, queuedAction: null },
    settings: { master: 0.8, sfx: 0.9, music: 0.45, shake: true, debug: false },
    logs: [],
    lastInput: null,
    lastTickDuration: 0,
    summary: { kills: {}, damageTaken: 0, tilesMoved: 0, hazardsTriggered: 0, perksChosen: [] },
    countdown: 0,
    meta: { firstRunHint: true },
  };
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function inBounds(x, y) {
  return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
}

export function cellAt(state, x, y) {
  if (!inBounds(x, y)) return null;
  return state.layout[y][x];
}

export function isWalkable(state, x, y, phased = false) {
  const cell = cellAt(state, x, y);
  if (!cell) return false;
  if (phased) return true;
  return cell.type !== 'wall';
}

export function serializePerks(perks) {
  return perks.map((p) => p.id).join(',');
}

// Action templates
export const Actions = {
  idle: () => ({ type: 'IDLE' }),
  move: (dir) => ({ type: 'MOVE', dir }),
  attack: (dir) => ({ type: 'ATTACK', dir }),
  dash: (dir) => ({ type: 'DASH', dir }),
  line: (dir) => ({ type: 'LINE', dir }),
  phase: (target) => ({ type: 'PHASE', target }),
};

export function log(state, entry) {
  const clone = { tick: state.tick, ...entry };
  state.logs.push(clone);
  if (state.logs.length > MAX_LOG) state.logs.shift();
}

export function seededRandom(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}
