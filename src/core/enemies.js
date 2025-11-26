// Enemy archetypes and behavior parameters.
// Each AI returns an action object to be consumed by stepGame.
import { Actions, DIRECTIONS } from './state.js';

const offsets = Object.values(DIRECTIONS);

export const enemyCatalog = {
  chaser: {
    name: 'Charger',
    color: 'var(--accent-amber)',
    hp: 6,
    damage: 2,
    speed: 1,
    ai: 'chaser',
  },
  shooter: {
    name: 'Liner',
    color: 'var(--accent-cyan)',
    hp: 4,
    damage: 1,
    speed: 1,
    ai: 'shooter',
  },
  controller: {
    name: 'Warden',
    color: 'var(--accent-mag)',
    hp: 5,
    damage: 1,
    speed: 1,
    ai: 'controller',
  },
  bulwark: {
    name: 'Bulwark',
    color: 'var(--ink)',
    hp: 9,
    damage: 2,
    speed: 1,
    ai: 'bulwark',
  },
};

export function createEnemy(kind, id, x, y) {
  const def = enemyCatalog[kind];
  return {
    id: `e${id}`,
    kind,
    x,
    y,
    hp: def.hp,
    damage: def.damage,
    speed: def.speed,
    ai: def.ai,
    windup: 0,
    charge: 0,
    telegraph: null,
    cooldowns: { attack: 0, special: 0 },
  };
}

function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function closestPlayer(state, enemy) {
  let best = state.players[0];
  let dist = distance(enemy, best);
  state.players.forEach((p) => {
    const d = distance(enemy, p);
    if (d < dist) {
      dist = d;
      best = p;
    }
  });
  return best;
}

export function decideEnemyAction(state, enemy) {
  const target = closestPlayer(state, enemy);
  if (!target) return Actions.idle();
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const preferX = Math.abs(dx) >= Math.abs(dy);

  const lineDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  const cardinal = preferX ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

  switch (enemy.ai) {
    case 'chaser': {
      if (enemy.windup > 0) return Actions.dash(cardinal);
      if (distance(enemy, target) <= 1) {
        enemy.windup = 1;
        return Actions.attack(cardinal);
      }
      if (Math.abs(dx) + Math.abs(dy) <= 2 && enemy.cooldowns.attack === 0) {
        enemy.cooldowns.attack = 2;
        return Actions.attack(cardinal);
      }
      return Actions.move(cardinal);
    }
    case 'shooter': {
      if (distance(enemy, target) <= 1) {
        return Actions.move(dx > 0 ? 'right' : 'left');
      }
      if (Math.abs(dx) === 0 || Math.abs(dy) === 0) {
        if (enemy.windup > 0) {
          enemy.windup = 0;
          return { type: 'FIRE', dir: lineDir, ranged: true };
        }
        enemy.windup = 1;
        enemy.telegraph = { type: 'line', dir: lineDir };
        return Actions.idle();
      }
      return Actions.move(cardinal);
    }
    case 'controller': {
      if (enemy.cooldowns.special <= 0 && distance(enemy, target) <= 4) {
        enemy.cooldowns.special = 4;
        enemy.telegraph = { type: 'cross', center: { x: target.x, y: target.y } };
        return { type: 'SEED_HAZARD', center: { x: target.x, y: target.y } };
      }
      if (distance(enemy, target) <= 1) return Actions.attack(cardinal);
      return Actions.move(cardinal);
    }
    case 'bulwark': {
      if (distance(enemy, target) <= 2 && enemy.cooldowns.attack === 0) {
        enemy.cooldowns.attack = 3;
        enemy.telegraph = { type: 'slam', dir: lineDir };
        return { type: 'SLAM', dir: lineDir };
      }
      // slow advance
      if ((enemy.tickOffset || 0) % 2 === 0) return Actions.move(cardinal);
      enemy.tickOffset = (enemy.tickOffset || 0) + 1;
      return Actions.idle();
    }
    default:
      return Actions.move(cardinal);
  }
}

export function enemyWeightByWave(wave) {
  return [
    { kind: 'chaser', weight: 2 + wave },
    { kind: 'shooter', weight: 1 + wave * 0.5 },
    { kind: 'controller', weight: Math.max(1, wave - 1) },
    { kind: 'bulwark', weight: Math.max(0, wave - 2) },
  ];
}

export function pickEnemyKind(rng, wave) {
  const weights = enemyWeightByWave(wave);
  const total = weights.reduce((s, w) => s + w.weight, 0);
  let roll = rng() * total;
  for (const w of weights) {
    if (roll < w.weight) return w.kind;
    roll -= w.weight;
  }
  return 'chaser';
}

export function spawnEnemies(state, count, rng) {
  const enemies = [];
  let attempts = 0;
  while (enemies.length < count && attempts < 200) {
    const x = Math.floor(rng() * state.gridSize);
    const y = Math.floor(rng() * state.gridSize);
    attempts++;
    const cell = state.layout[y][x];
    const occupied = state.players.some((p) => p.x === x && p.y === y) || enemies.some((e) => e.x === x && e.y === y);
    if (cell.type === 'wall' || occupied) continue;
    const kind = pickEnemyKind(rng, state.wave);
    enemies.push(createEnemy(kind, `${state.tick}-${enemies.length}`, x, y));
  }
  return enemies;
}
