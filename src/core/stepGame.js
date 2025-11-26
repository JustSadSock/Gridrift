import { cloneState, Actions, DIRECTIONS, isWalkable, cellAt, inBounds } from './state.js';
import { decideEnemyAction, spawnWave } from './enemies.js';
import { applyPerkChoice, perkValue, rollPerks } from './perks.js';

// Pure function to produce next state
export function stepGame(prev, inputs) {
  const state = cloneState(prev);
  const start = performance.now();
  state.tick += 1;
  state.effects = [];
  handleHazards(state);
  const player = state.players[0];
  if (player.hp <= 0) return state;

  const playerAction = pickPlayerAction(state, inputs[0] || {});
  const enemyActions = state.enemies.map((e) => decideEnemyAction(state, e, player));
  resolveActions(state, playerAction, enemyActions);
  cleanup(state);
  checkWave(state);
  state.lastTickDuration = performance.now() - start;
  return state;
}

function handleHazards(state) {
  // Toggle hazards based on tick cycles
  state.layout.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell.type === 'hazard') {
        const cycle = (state.tick + cell.hazardCycle) % 4;
        cell.active = cycle < 2;
      }
    });
  });
  // Remove expired hazards spawned by controller/perks
  state.hazards = state.hazards.filter((h) => h.until > state.tick);
  state.hazards.forEach((h) => {
    const cell = cellAt(state, h.x, h.y);
    if (cell) cell.active = true;
  });
}

function pickPlayerAction(state, input) {
  const player = state.players[0];
  // Prioritize dash > cast > attack > move
  if (input.dash && player.cooldowns.dash <= 0 && player.energy >= 1) {
    return Actions.dash(input.dir || player.facing);
  }
  if (input.line && player.cooldowns.line <= 0 && player.energy >= 1) {
    return Actions.line(input.dir || player.facing);
  }
  if (input.phase && player.cooldowns.phase <= 0 && player.energy >= 1) {
    return Actions.phase(input.target || { x: player.x, y: player.y });
  }
  if (input.attack && player.cooldowns.attack <= 0) {
    return Actions.attack(input.dir || player.facing);
  }
  if (input.dir) return Actions.move(input.dir);
  return Actions.idle();
}

function resolveActions(state, playerAction, enemyActions) {
  const player = state.players[0];
  const desiredPositions = new Map();
  const enemyDesired = [];

  // Player action resolution
  resolvePlayer(state, playerAction, desiredPositions);

  // Enemy actions
  state.enemies.forEach((enemy, idx) => {
    const action = enemyActions[idx] || Actions.idle();
    enemyDesired.push({ enemy, action });
  });

  // Execute movement first
  const occupied = new Set([`${player.x},${player.y}`]);
  state.enemies.forEach((e) => occupied.add(`${e.x},${e.y}`));

  // Move player
  if (desiredPositions.has('player')) {
    const next = desiredPositions.get('player');
    if (!occupied.has(`${next.x},${next.y}`) && isWalkable(state, next.x, next.y)) {
      occupied.delete(`${player.x},${player.y}`);
      player.x = next.x; player.y = next.y;
      occupied.add(`${player.x},${player.y}`);
    }
  }

  // Move enemies
  enemyDesired.forEach(({ enemy, action }) => {
    if (action.type === 'MOVE' || action.type === 'DASH') {
      const steps = action.type === 'DASH' ? 2 + perkValue(state.players[0], 'dashRange') : 1;
      let nx = enemy.x; let ny = enemy.y;
      for (let i = 0; i < steps; i++) {
        const dir = DIRECTIONS[action.dir];
        const tx = nx + dir.x; const ty = ny + dir.y;
        if (isWalkable(state, tx, ty)) { nx = tx; ny = ty; }
      }
      if (!occupied.has(`${nx},${ny}`)) {
        occupied.delete(`${enemy.x},${enemy.y}`);
        enemy.x = nx; enemy.y = ny;
        occupied.add(`${enemy.x},${enemy.y}`);
      }
    }
  });

  // Attacks after movement
  resolveAttacks(state, playerAction, enemyDesired);
}

function resolvePlayer(state, action, desiredPositions) {
  const player = state.players[0];
  const dir = DIRECTIONS[action.dir] || { x: 0, y: 0 };
  switch (action.type) {
    case 'MOVE': {
      const tx = player.x + dir.x;
      const ty = player.y + dir.y;
      if (isWalkable(state, tx, ty)) desiredPositions.set('player', { x: tx, y: ty });
      player.facing = action.dir;
      break;
    }
    case 'DASH': {
      const range = 2 + perkValue(player, 'dashRange');
      let tx = player.x; let ty = player.y;
      for (let i = 0; i < range; i++) {
        const nx = tx + dir.x; const ny = ty + dir.y;
        if (isWalkable(state, nx, ny)) { tx = nx; ty = ny; }
      }
      desiredPositions.set('player', { x: tx, y: ty });
      player.cooldowns.dash = Math.max(2 - perkValue(player, 'speed'), 1);
      player.energy -= 1;
      spawnTrail(state, player, dir);
      player.facing = action.dir;
      break;
    }
    case 'LINE': {
      const range = 2 + perkValue(player, 'range');
      player.energy -= 1;
      player.cooldowns.line = Math.max(2 - perkValue(player, 'speed'), 1);
      player.facing = action.dir;
      for (let i = 1; i <= range; i++) {
        const tx = player.x + dir.x * i;
        const ty = player.y + dir.y * i;
        damageEnemiesAt(state, tx, ty, 2);
        if (perkValue(player, 'pulseBurn')) igniteHazard(state, tx, ty);
      }
      break;
    }
    case 'PHASE': {
      const target = action.target;
      if (!target) break;
      const dist = Math.abs(target.x - player.x) + Math.abs(target.y - player.y);
      if (dist <= 2 && isWalkable(state, target.x, target.y)) {
        player.x = target.x; player.y = target.y;
        player.energy -= 1;
        player.cooldowns.phase = Math.max(3 - perkValue(player, 'speed'), 1);
        if (perkValue(player, 'phaseHazard')) state.hazards.push({ x: target.x, y: target.y, until: state.tick + 2 });
      }
      break;
    }
    case 'ATTACK': {
      const tx = player.x + dir.x;
      const ty = player.y + dir.y;
      damageEnemiesAt(state, tx, ty, 2, { push: perkValue(player, 'push') });
      player.cooldowns.attack = Math.max(1 - perkValue(player, 'speed'), 0);
      player.facing = action.dir;
      break;
    }
    default:
      break;
  }
}

function resolveAttacks(state, playerAction, enemyDesired) {
  const player = state.players[0];
  // Player damage intake
  enemyDesired.forEach(({ enemy, action }) => {
    if (enemy.hp <= 0) return;
    switch (action.type) {
      case 'ATTACK': {
        const dir = DIRECTIONS[action.dir];
        const tx = enemy.x + dir.x; const ty = enemy.y + dir.y;
        if (tx === player.x && ty === player.y) applyDamage(state, player, enemy.damage);
        break;
      }
      case 'SHOOT': {
        const dir = DIRECTIONS[action.dir];
        for (let i = 1; i <= 4; i++) {
          const tx = enemy.x + dir.x * i; const ty = enemy.y + dir.y * i;
          if (!inBounds(tx, ty) || cellAt(state, tx, ty)?.type === 'wall') break;
          state.projectiles.push({ x: tx, y: ty, until: state.tick + 1 });
          if (tx === player.x && ty === player.y) applyDamage(state, player, enemy.damage);
        }
        break;
      }
      case 'CAST_HAZARD': {
        action.pattern.forEach((p) => state.hazards.push({ x: p.x, y: p.y, until: state.tick + 3 }));
        break;
      }
      default:
        break;
    }
  });

  // Player offensive actions already handled in resolvePlayer; now tick cooldowns and energy regen
  tickPlayer(state);
  tickEnemies(state);
}

function tickPlayer(state) {
  const player = state.players[0];
  ['dash', 'line', 'phase', 'attack'].forEach((k) => {
    if (player.cooldowns[k] > 0) player.cooldowns[k] -= 1;
  });
  const regen = 0.05 + perkValue(player, 'energyRegen');
  player.energy = Math.min(player.maxEnergy, player.energy + regen);
  // Hazards damage player
  if (isHazard(state, player.x, player.y)) applyDamage(state, player, 1);
  const cell = cellAt(state, player.x, player.y);
  if (cell?.type === 'node') {
    player.energy = Math.min(player.maxEnergy, player.energy + 0.5 + perkValue(player, 'nodeBoost'));
    player.shield = Math.min(3, player.shield + perkValue(player, 'nodeBoost'));
  }
}

function tickEnemies(state) {
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}

function applyDamage(state, target, dmg) {
  let actual = dmg;
  if (target.shield) {
    const absorbed = Math.min(target.shield, dmg);
    target.shield -= absorbed;
    actual -= absorbed;
  }
  if (actual <= 0) return;
  target.hp -= actual;
  state.effects.push({ type: 'hit', x: target.x, y: target.y, tick: state.tick });
}

function damageEnemiesAt(state, x, y, dmg, opts = {}) {
  state.enemies.forEach((e) => {
    if (e.x === x && e.y === y && e.hp > 0) {
      e.hp -= dmg;
      if (opts.push) {
        const dir = { x: Math.sign(e.x - state.players[0].x), y: Math.sign(e.y - state.players[0].y) };
        const nx = e.x + dir.x; const ny = e.y + dir.y;
        if (isWalkable(state, nx, ny)) { e.x = nx; e.y = ny; }
      }
      if (e.hp <= 0) {
        state.players[0].score += Math.floor(10 * (1 + perkValue(state.players[0], 'score')));
        if (perkValue(state.players[0], 'shieldOnKill')) state.players[0].shield += 1;
      }
      state.effects.push({ type: 'hit', x, y, tick: state.tick });
    }
  });
}

function isHazard(state, x, y) {
  const cell = cellAt(state, x, y);
  if (cell?.type === 'hazard' && cell.active) return true;
  return state.hazards.some((h) => h.x === x && h.y === y && h.until > state.tick);
}

function spawnTrail(state, player, dir) {
  if (!perkValue(player, 'trail')) return;
  const tx = player.x - dir.x; const ty = player.y - dir.y;
  if (inBounds(tx, ty)) state.hazards.push({ x: tx, y: ty, until: state.tick + 2 });
}

function igniteHazard(state, x, y) {
  const cell = cellAt(state, x, y);
  if (cell && cell.type === 'hazard') cell.active = true;
}

function cleanup(state) {
  state.projectiles = state.projectiles.filter((p) => p.until > state.tick);
  state.effects = state.effects.filter((e) => state.tick - e.tick < 3);
}

function checkWave(state) {
  if (state.enemies.length === 0 && !state.ui.gameOver) {
    // Wave complete
    state.wave += 1;
    state.ui.perkSelection = true;
    state.perkDraft = rollPerks(Math.random);
    state.ui.paused = true;
  }
  const player = state.players[0];
  if (player.hp <= 0 && !state.ui.gameOver) {
    state.ui.gameOver = true;
    state.ui.paused = true;
  }
}

export function startWave(state) {
  state.ui.perkSelection = false;
  state.ui.paused = false;
  spawnWave(state);
}

export function choosePerk(state, perkId) {
  const perk = state.perkDraft.find((p) => p.id === perkId);
  if (!perk) return;
  applyPerkChoice(state, perk);
  startWave(state);
}
