import { log } from './state.js';

export const PERK_POOL = [
  { id: 'hp1', name: 'Redundant Plating', desc: '+1 max HP, heal 1.', apply: (p) => { p.maxHp += 1; p.hp = Math.min(p.hp + 1, p.maxHp); } },
  { id: 'push', name: 'Recoil Edge', desc: 'Melee pushes targets back.', apply: (p) => p.perks.push({ id: 'push', value: 1 }) },
  { id: 'trail', name: 'Sparking Wake', desc: 'Dash leaves hazards for 2 ticks.', apply: (p) => p.perks.push({ id: 'trail', value: 2 }) },
  { id: 'range', name: 'Extended Pulse', desc: 'Line Pulse range +1.', apply: (p) => p.perks.push({ id: 'range', value: 1 }) },
  { id: 'energy', name: 'Capacitor Mesh', desc: 'Energy +1, regen faster.', apply: (p) => { p.maxEnergy += 1; p.energy = p.maxEnergy; p.perks.push({ id: 'energyRegen', value: 0.5 }); } },
  { id: 'speed', name: 'Ticklighter', desc: 'Action cooldowns shrink.', apply: (p) => p.perks.push({ id: 'speed', value: 0.1 }) },
  { id: 'shield', name: 'Kill Shield', desc: 'Gain shield on kill.', apply: (p) => p.perks.push({ id: 'shieldOnKill', value: 1 }) },
  { id: 'score', name: 'Signal Amplifier', desc: 'Score gains x1.2.', apply: (p) => p.perks.push({ id: 'score', value: 0.2 }) },
  { id: 'dash', name: 'Overstep', desc: 'Dash range +1.', apply: (p) => p.perks.push({ id: 'dashRange', value: 1 }) },
  { id: 'node', name: 'Node Whisper', desc: 'Nodes grant energy & shield.', apply: (p) => p.perks.push({ id: 'nodeBoost', value: 1 }) },
  { id: 'pulseBurn', name: 'Hot Rail', desc: 'Pulse ignites hazards early.', apply: (p) => p.perks.push({ id: 'pulseBurn', value: 1 }) },
  { id: 'phase', name: 'Echo Step', desc: 'Phase leaves decoy hazard.', apply: (p) => p.perks.push({ id: 'phaseHazard', value: 1 }) },
];

export function rollPerks(rngFn) {
  const candidates = [];
  const pool = [...PERK_POOL];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(rngFn() * pool.length);
    candidates.push(pool.splice(idx, 1)[0]);
  }
  return candidates;
}

export function applyPerkChoice(state, perk) {
  const player = state.players[0];
  perk.apply(player);
  player.perks.push({ id: perk.id, name: perk.name, desc: perk.desc });
  log(state, { type: 'perk', perk: perk.id });
}

export function perkValue(player, id) {
  return player.perks.filter((p) => p.id === id).reduce((a, b) => a + (b.value || 0), 0);
}
