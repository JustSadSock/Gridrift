// State definitions and helpers for Gridrift: Tick Tactics
// Plain data objects to allow serialization and headless simulation.

export const GRID_SIZE = 9;
export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function createLayout() {
  // 9x9 handcrafted layout with choke points and hazards.
  const layout = [];
  const template = [
    'wwwwwwwww',
    'w...h...w',
    'w.w.w.w.w',
    'w.n...n.w',
    'w...w...w',
    'w.n...n.w',
    'w.w.h.w.w',
    'w...h...w',
    'wwwwwwwww',
  ];
  template.forEach((row, y) => {
    const cells = [];
    row.split('').forEach((ch, x) => {
      let type = 'empty';
      if (ch === 'w') type = 'wall';
      if (ch === 'h') type = 'hazard';
      if (ch === 'n') type = 'node';
      cells.push({ type, hazardCycle: ch === 'h' ? (x + y) % 3 : 0, active: true });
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
    hp: 10,
    maxHp: 10,
    energy: 3,
    maxEnergy: 3,
    speed: 1,
    score: 0,
    facing: 'up',
    perks: [],
    cooldowns: { dash: 0, line: 0, phase: 0, attack: 0 },
    shield: 0,
    status: [],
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
    wave: 1,
    rng: Math.random(),
    pendingPerkChoices: [],
    perkDraft: [],
    ui: { paused: false, perkSelection: false, title: true, help: false, gameOver: false },
    settings: { master: 0.8, sfx: 0.9, music: 0.5, shake: true, debug: false },
    logs: [],
    lastInput: null,
    lastTickDuration: 0,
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

export function isWalkable(state, x, y) {
  const cell = cellAt(state, x, y);
  if (!cell) return false;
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

export function baseEnemy(id, kind, x, y) {
  const stats = {
    charger: { hp: 5, damage: 2, speed: 1, ai: 'charger' },
    shooter: { hp: 3, damage: 1, speed: 1, ai: 'shooter' },
    controller: { hp: 4, damage: 1, speed: 1, ai: 'controller' },
  }[kind];
  return {
    id,
    kind,
    x,
    y,
    hp: stats.hp,
    damage: stats.damage,
    speed: stats.speed,
    ai: stats.ai,
    charge: 0,
    windup: 0,
    cooldowns: { attack: 0, special: 0 },
  };
}

export function log(state, entry) {
  const clone = { tick: state.tick, ...entry };
  state.logs.push(clone);
  if (state.logs.length > 50) state.logs.shift();
}

export function seededRandom(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}
