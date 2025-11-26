// Pure tick step function: previous state + inputs -> next state + events
// Designed to be deterministic for future replays or multiplayer lockstep.
import { Actions, DIRECTIONS, HAZARD_TYPES, STATUS_TYPES, cloneState, cellAt, inBounds, isWalkable, seededRandom } from './state.js';
import { decideEnemyAction, spawnEnemies } from './enemies.js';
import { draftPerks } from './perks.js';

const actionPriority = ['DASH', 'PHASE', 'LINE', 'ATTACK', 'MOVE', 'IDLE'];

function applyCooldowns(entity, factor = 1) {
  Object.keys(entity.cooldowns).forEach((k) => {
    if (entity.cooldowns[k] > 0) entity.cooldowns[k] = Math.max(0, entity.cooldowns[k] - factor);
  });
}

function hasPerk(player, id) {
  return player.perks.some((p) => p.id === id);
}

function dirToVector(dir) {
  return DIRECTIONS[dir] || { x: 0, y: 0 };
}

function moveEntity(state, entity, dir, phased = false) {
  const v = dirToVector(dir);
  const nx = entity.x + v.x;
  const ny = entity.y + v.y;
  if (isWalkable(state, nx, ny, phased)) {
    entity.x = nx;
    entity.y = ny;
    return true;
  }
  return false;
}

function applyDamage(target, amount) {
  let remaining = amount;
  if (target.shield && target.shield > 0) {
    const absorb = Math.min(target.shield, remaining);
    target.shield -= absorb;
    remaining -= absorb;
  }
  if (remaining > 0) {
    target.hp -= remaining;
  }
}

function resolvePlayerAction(state, player, action, events, rng) {
  if (!action) return;
  switch (action.type) {
    case 'MOVE': {
      const phased = player.status.some((s) => s.type === STATUS_TYPES.phased);
      if (moveEntity(state, player, action.dir, phased)) {
        events.push({ type: 'player-move', id: player.id, to: { x: player.x, y: player.y } });
        state.summary.tilesMoved += 1;
        player.facing = action.dir;
      }
      break;
    }
    case 'ATTACK': {
      if (player.cooldowns.attack > 0) break;
      player.cooldowns.attack = Math.max(1, 2 - player.speed * 0.05);
      player.facing = action.dir;
      const v = dirToVector(action.dir);
      const tx = player.x + v.x;
      const ty = player.y + v.y;
      events.push({ type: 'player-attack', origin: { x: player.x, y: player.y }, dir: action.dir });
      state.enemies.forEach((e) => {
        if (e.x === tx && e.y === ty) {
          applyDamage(e, 2);
          if (hasPerk(player, 'push-strike')) {
            moveEntity(state, e, action.dir, false);
          }
          events.push({ type: 'hit', target: e.id, amount: 2 });
        }
      });
      break;
    }
    case 'DASH': {
      if (player.cooldowns.dash > 0) break;
      player.cooldowns.dash = hasPerk(player, 'dash-reset') ? 2 : 3;
      player.facing = action.dir;
      const v = dirToVector(action.dir);
      let nx = player.x + v.x * 2;
      let ny = player.y + v.y * 2;
      if (!isWalkable(state, nx, ny, true)) {
        nx = player.x + v.x;
        ny = player.y + v.y;
      }
      player.x = nx;
      player.y = ny;
      events.push({ type: 'player-dash', to: { x: nx, y: ny }, dir: action.dir });
      if (hasPerk(player, 'dash-trail')) {
        state.hazards.push({ type: HAZARD_TYPES.pulse, x: nx - v.x, y: ny - v.y, timer: 1, damage: 1 });
      }
      break;
    }
    case 'LINE': {
      if (player.cooldowns.line > 0 || player.energy <= 0) break;
      const extraRange = hasPerk(player, 'pulse-range') ? 1 : 0;
      player.energy -= 1;
      player.cooldowns.line = 3;
      const v = dirToVector(action.dir);
      player.facing = action.dir;
      events.push({ type: 'player-line', dir: action.dir });
      for (let i = 1; i <= 3 + extraRange; i++) {
        const tx = player.x + v.x * i;
        const ty = player.y + v.y * i;
        if (!inBounds(tx, ty)) break;
        state.enemies.forEach((e) => {
          if (e.x === tx && e.y === ty) {
            applyDamage(e, hasPerk(player, 'line-charge') ? 3 : 2);
            if (hasPerk(player, 'line-charge')) e.stunned = 1;
            events.push({ type: 'hit', target: e.id, amount: 2 });
          }
        });
        state.projectiles.push({ from: { x: player.x, y: player.y }, to: { x: tx, y: ty }, ttl: 1 });
      }
      break;
    }
    case 'PHASE': {
      if (player.cooldowns.phase > 0 || player.energy <= 0) break;
      const { target } = action;
      const dist = Math.abs(target.x - player.x) + Math.abs(target.y - player.y);
      if (dist > 2) break;
      if (!isWalkable(state, target.x, target.y, true)) break;
      player.energy -= 1;
      player.cooldowns.phase = 3;
      player.status.push({ type: STATUS_TYPES.phased, duration: 2 });
      if (hasPerk(player, 'phase-breach')) {
        player.shield = Math.max(player.shield, 2);
      }
      player.x = target.x;
      player.y = target.y;
      events.push({ type: 'player-phase', to: target });
      break;
    }
    default:
      break;
  }
}

function updateHazards(state, events) {
  const nextHazards = [];
  state.hazards.forEach((h) => {
    const newHazard = { ...h, timer: h.timer - 1 };
    if (newHazard.timer <= 0) {
      events.push({ type: 'hazard-trigger', hazard: h });
      state.players.forEach((p) => {
        if (p.x === h.x && p.y === h.y) {
          applyDamage(p, h.damage || 1);
          state.summary.damageTaken += h.damage || 1;
        }
      });
      state.enemies.forEach((e) => {
        if (e.x === h.x && e.y === h.y) applyDamage(e, h.damage || 1);
      });
    } else {
      nextHazards.push(newHazard);
    }
  });
  state.hazards = nextHazards;
}

function updateNodes(state, events) {
  state.players.forEach((p) => {
    const cell = cellAt(state, p.x, p.y);
    if (cell && cell.type === 'node') {
      p.energy = Math.min(p.maxEnergy, p.energy + 1);
      events.push({ type: 'node', at: { x: p.x, y: p.y } });
    }
    if (cell && cell.type === 'hazard' && hasPerk(p, 'hazard-harmony')) {
      p.energy = Math.min(p.maxEnergy, p.energy + 1);
    }
  });
}

function removeDead(state, events) {
  state.enemies = state.enemies.filter((e) => {
    if (e.hp <= 0) {
      events.push({ type: 'enemy-dead', id: e.id, kind: e.kind });
      state.summary.kills[e.kind] = (state.summary.kills[e.kind] || 0) + 1;
      state.players[0].score += hasPerk(state.players[0], 'score-mult') ? 12 : 10;
      if (hasPerk(state.players[0], 'shield-on-kill')) {
        state.players[0].shield = Math.max(state.players[0].shield, 1);
        state.players[0].status.push({ type: STATUS_TYPES.shield, duration: 2 });
      }
      return false;
    }
    return true;
  });
  state.players = state.players.filter((p) => p.hp > 0);
}

function spawnHazardsFromLayout(state, tick, events) {
  state.layout.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell.type === 'hazard') {
        const cycle = (tick + cell.hazardCycle) % 4;
        if (cycle === 0) {
          const type = cell.hazardSeed || HAZARD_TYPES.pulse;
          const hazard = { type, x, y, timer: type === HAZARD_TYPES.slow ? 3 : 2, damage: type === HAZARD_TYPES.phase ? 0 : 1 };
          state.hazards.push(hazard);
          events.push({ type: 'hazard-arm', hazard });
        }
      }
    });
  });
}

function applyEnemyActions(state, planned, events) {
  planned.forEach(({ enemy, action }) => {
    if (action.type === 'MOVE') moveEntity(state, enemy, action.dir, false);
    if (action.type === 'ATTACK') {
      const v = dirToVector(action.dir);
      const tx = enemy.x + v.x;
      const ty = enemy.y + v.y;
      state.players.forEach((p) => {
        if (p.x === tx && p.y === ty) {
          applyDamage(p, enemy.damage);
          state.summary.damageTaken += enemy.damage;
          events.push({ type: 'hit-player', from: enemy.id, amount: enemy.damage });
        }
      });
    }
    if (action.type === 'DASH') {
      moveEntity(state, enemy, action.dir, true);
      moveEntity(state, enemy, action.dir, true);
      events.push({ type: 'enemy-dash', id: enemy.id });
    }
    if (action.type === 'FIRE') {
      const v = dirToVector(action.dir);
      for (let i = 1; i < state.gridSize; i++) {
        const tx = enemy.x + v.x * i;
        const ty = enemy.y + v.y * i;
        if (!inBounds(tx, ty)) break;
        state.projectiles.push({ from: { x: enemy.x, y: enemy.y }, to: { x: tx, y: ty }, hostile: true, ttl: 1 });
      }
      events.push({ type: 'enemy-fire', id: enemy.id, dir: action.dir });
    }
    if (action.type === 'SEED_HAZARD') {
      const c = action.center;
      const tiles = [
        { x: c.x, y: c.y },
        { x: c.x + 1, y: c.y },
        { x: c.x - 1, y: c.y },
        { x: c.x, y: c.y + 1 },
        { x: c.x, y: c.y - 1 },
      ];
      tiles.forEach((t) => {
        if (inBounds(t.x, t.y)) state.hazards.push({ type: HAZARD_TYPES.pulse, x: t.x, y: t.y, timer: 2, damage: enemy.damage });
      });
      events.push({ type: 'hazard-seed', tiles });
    }
    if (action.type === 'SLAM') {
      const v = dirToVector(action.dir);
      for (let i = 1; i <= 2; i++) {
        const tx = enemy.x + v.x * i;
        const ty = enemy.y + v.y * i;
        state.players.forEach((p) => {
          if (p.x === tx && p.y === ty) {
            applyDamage(p, enemy.damage + 1);
            state.summary.damageTaken += enemy.damage + 1;
            events.push({ type: 'hit-player', from: enemy.id, amount: enemy.damage + 1 });
          }
        });
      }
    }
  });
}

function resolveProjectiles(state, events) {
  const nextProjectiles = [];
  state.projectiles.forEach((p) => {
    state.players.forEach((pl) => {
      if (pl.x === p.to.x && pl.y === p.to.y) {
        applyDamage(pl, 1);
        state.summary.damageTaken += 1;
        events.push({ type: 'hit-player', from: 'projectile', amount: 1 });
      }
    });
    state.enemies.forEach((e) => {
      if (!p.hostile && e.x === p.to.x && e.y === p.to.y) {
        applyDamage(e, 1);
        events.push({ type: 'hit', target: e.id, amount: 1 });
      }
    });
    if (p.ttl > 1) nextProjectiles.push({ ...p, ttl: p.ttl - 1 });
  });
  state.projectiles = nextProjectiles;
}

function tickStatuses(state) {
  state.players.forEach((p) => {
    p.status = p.status
      .map((s) => ({ ...s, duration: s.duration - 1 }))
      .filter((s) => s.duration > 0);
    if (!p.status.some((s) => s.type === STATUS_TYPES.shield)) {
      p.shield = Math.max(0, p.shield - 1);
    }
  });
  state.enemies.forEach((e) => {
    if (e.stunned) e.stunned -= 1;
  });
}

function regenEnergy(state) {
  state.players.forEach((p) => {
    const rate = hasPerk(p, 'energy-regen') ? 0.5 : 0.25;
    p.energy = Math.min(p.maxEnergy, p.energy + rate);
  });
}

function playerQueuedAction(player, input) {
  if (!input) return Actions.idle();
  return input;
}

function newWave(state, rng, events) {
  const spawnCount = Math.min(6, 3 + Math.floor(state.wave * 0.8));
  const fresh = spawnEnemies(state, spawnCount, rng);
  state.enemies.push(...fresh);
  state.wave += 1;
  events.push({ type: 'wave-start', wave: state.wave });
}

function maybePerkDraft(state, rng, events) {
  if (state.enemies.length === 0 && !state.ui.perkSelection) {
    state.ui.perkSelection = true;
    state.perkDraft = draftPerks(rng, 3);
    events.push({ type: 'perk-draft', options: state.perkDraft });
  }
}

export function stepGame(prevState, inputsForTick) {
  const state = cloneState(prevState);
  const events = [];
  const rng = seededRandom(state.rngSeed + state.tick);
  const start = performance.now ? performance.now() : Date.now();

  if (state.ui.title || state.ui.perkSelection || state.ui.help || state.ui.gameOver || state.ui.paused) {
    return { state, events };
  }

  // hazard seeds from layout each cycle
  spawnHazardsFromLayout(state, state.tick, events);

  // Determine player actions
  const planned = state.players.map((p, idx) => ({ player: p, action: playerQueuedAction(p, inputsForTick[idx]) }));
  // Sort by priority
  planned.sort((a, b) => actionPriority.indexOf(a.action.type) - actionPriority.indexOf(b.action.type));
  planned.forEach(({ player, action }) => resolvePlayerAction(state, player, action, events, rng));

  // Enemy decision phase
  const enemyPlans = state.enemies
    .filter((e) => !e.stunned)
    .map((enemy) => ({ enemy, action: decideEnemyAction(state, enemy) }));

  applyEnemyActions(state, enemyPlans, events);

  // Projectiles resolve
  resolveProjectiles(state, events);

  // Hazard countdowns and triggers
  updateHazards(state, events);

  // Nodes and passive energy
  updateNodes(state, events);
  regenEnergy(state);

  // Cooldowns, statuses
  state.players.forEach((p) => {
    const factor = hasPerk(p, 'speed') ? 1.1 : 1;
    applyCooldowns(p, factor);
  });
  state.enemies.forEach((e) => applyCooldowns(e));
  tickStatuses(state);

  removeDead(state, events);

  if (state.players.length === 0) {
    state.ui.gameOver = true;
    events.push({ type: 'game-over' });
  }

  if (state.enemies.length === 0 && !state.ui.gameOver) {
    if (state.ui.perkSelection) {
      // wait for player choice
    } else {
      newWave(state, rng, events);
    }
    maybePerkDraft(state, rng, events);
  }

  state.tick += 1;
  state.countdown = 0;
  state.rngSeed += 1;
  state.lastTickDuration = (performance.now ? performance.now() : Date.now()) - start;

  return { state, events };
}
