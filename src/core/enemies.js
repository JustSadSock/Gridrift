import { Actions, DIRECTIONS, isWalkable, baseEnemy, inBounds } from './state.js';

// Enemy action decision functions
export function decideEnemyAction(state, enemy, player) {
  // Each enemy archetype has different behaviors; AI returns an action object.
  if (enemy.hp <= 0) return Actions.idle();
  switch (enemy.ai) {
    case 'charger':
      return chargerAI(state, enemy, player);
    case 'shooter':
      return shooterAI(state, enemy, player);
    case 'controller':
      return controllerAI(state, enemy, player);
    default:
      return Actions.idle();
  }
}

function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function stepToward(state, from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  const opts = [];
  if (dx !== 0) opts.push({ x: from.x + dx, y: from.y });
  if (dy !== 0) opts.push({ x: from.x, y: from.y + dy });
  for (const pos of opts) {
    if (isWalkable(state, pos.x, pos.y)) return pos;
  }
  return { x: from.x, y: from.y };
}

function chargerAI(state, enemy, player) {
  if (enemy.cooldowns.special > 0) enemy.cooldowns.special -= 1;
  if (distance(enemy, player) === 1 && enemy.cooldowns.attack <= 0) {
    enemy.cooldowns.attack = 1;
    return Actions.attack(enemy.facing || 'up');
  }
  // Charge up dash when aligned
  if (enemy.cooldowns.special <= 0 && (enemy.x === player.x || enemy.y === player.y)) {
    enemy.cooldowns.special = 3;
    enemy.charge = 1;
    enemy.facing = enemy.x === player.x ? (player.y > enemy.y ? 'down' : 'up') : (player.x > enemy.x ? 'right' : 'left');
    return Actions.idle();
  }
  if (enemy.charge) {
    enemy.charge = 0;
    const dir = DIRECTIONS[enemy.facing];
    return Actions.dash(enemy.facing);
  }
  const next = stepToward(state, enemy, player);
  const dir = next.x > enemy.x ? 'right' : next.x < enemy.x ? 'left' : next.y > enemy.y ? 'down' : 'up';
  enemy.facing = dir;
  return Actions.move(dir);
}

function shooterAI(state, enemy, player) {
  if (enemy.cooldowns.attack > 0) enemy.cooldowns.attack -= 1;
  if (enemy.cooldowns.special > 0) enemy.cooldowns.special -= 1;
  const dist = distance(enemy, player);
  // Keep distance
  if (dist < 3) {
    // kite away
    const dx = Math.sign(enemy.x - player.x);
    const dy = Math.sign(enemy.y - player.y);
    const opts = [
      { x: enemy.x + dx, y: enemy.y },
      { x: enemy.x, y: enemy.y + dy },
    ];
    for (const pos of opts) {
      if (isWalkable(state, pos.x, pos.y)) {
        const dir = pos.x > enemy.x ? 'right' : pos.x < enemy.x ? 'left' : pos.y > enemy.y ? 'down' : 'up';
        enemy.facing = dir;
        return Actions.move(dir);
      }
    }
  }
  if ((enemy.x === player.x || enemy.y === player.y) && dist <= 4 && enemy.cooldowns.attack <= 0) {
    enemy.cooldowns.attack = 3;
    enemy.windup = 1;
    enemy.facing = enemy.x === player.x ? (player.y > enemy.y ? 'down' : 'up') : (player.x > enemy.x ? 'right' : 'left');
    return Actions.idle();
  }
  if (enemy.windup) {
    enemy.windup = 0;
    return { type: 'SHOOT', dir: enemy.facing };
  }
  const next = stepToward(state, enemy, player);
  const dir = next.x > enemy.x ? 'right' : next.x < enemy.x ? 'left' : next.y > enemy.y ? 'down' : 'up';
  enemy.facing = dir;
  return Actions.move(dir);
}

function controllerAI(state, enemy, player) {
  if (enemy.cooldowns.special > 0) enemy.cooldowns.special -= 1;
  if (enemy.cooldowns.attack > 0) enemy.cooldowns.attack -= 1;
  const dist = distance(enemy, player);
  if (dist <= 2 && enemy.cooldowns.attack <= 0) {
    enemy.cooldowns.attack = 2;
    enemy.facing = enemy.x === player.x ? (player.y > enemy.y ? 'down' : 'up') : (player.x > enemy.x ? 'right' : 'left');
    return Actions.attack(enemy.facing);
  }
  if (enemy.cooldowns.special <= 0) {
    enemy.cooldowns.special = 4;
    // Place hazard on nearby tiles
    return { type: 'CAST_HAZARD', origin: { x: enemy.x, y: enemy.y }, pattern: selectPattern(enemy, state) };
  }
  const next = stepToward(state, enemy, player);
  const dir = next.x > enemy.x ? 'right' : next.x < enemy.x ? 'left' : next.y > enemy.y ? 'down' : 'up';
  enemy.facing = dir;
  return Actions.move(dir);
}

function selectPattern(enemy, state) {
  // Occasionally lock a row/col
  if (state.tick % 9 === 0) {
    const row = Math.floor(Math.random() * state.gridSize);
    return Array.from({ length: state.gridSize }, (_, x) => ({ x, y: row }));
  }
  const choices = [
    [{ x: enemy.x + 1, y: enemy.y }, { x: enemy.x - 1, y: enemy.y }],
    [{ x: enemy.x, y: enemy.y + 1 }, { x: enemy.x, y: enemy.y - 1 }],
    [{ x: enemy.x + 1, y: enemy.y + 1 }],
  ];
  const pick = choices[Math.floor(Math.random() * choices.length)];
  return pick.filter((p) => inBounds(p.x, p.y));
}

export function spawnWave(state) {
  const enemies = [];
  const positions = [
    { x: 1, y: 1 },
    { x: 7, y: 1 },
    { x: 1, y: 7 },
    { x: 7, y: 7 },
    { x: 4, y: 1 },
    { x: 4, y: 7 },
  ];
  const pool = ['charger', 'shooter', 'controller'];
  const count = Math.min(6, 2 + Math.floor(state.wave / 2));
  for (let i = 0; i < count; i++) {
    const kind = pool[(i + state.wave) % pool.length];
    const pos = positions[(i + state.wave) % positions.length];
    enemies.push(baseEnemy(`e${state.wave}-${i}`, kind, pos.x, pos.y));
  }
  state.enemies = enemies;
}
