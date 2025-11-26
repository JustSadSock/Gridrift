// Perk definitions and selection helpers.
export const perkPool = [
  {
    id: 'hp-plus',
    name: 'Redundancy',
    desc: '+1 max HP and heal 1.',
    tags: ['survival'],
    apply(player) {
      player.maxHp += 1;
      player.hp = Math.min(player.maxHp, player.hp + 1);
    },
  },
  {
    id: 'push-strike',
    name: 'Vector Slash',
    desc: 'Strike pushes enemies 1 cell.',
    tags: ['control', 'damage'],
    apply(player) {
      player.perks.push({ id: 'push-strike', data: {} });
    },
  },
  {
    id: 'dash-trail',
    name: 'Ion Trail',
    desc: 'Dash leaves a pulsing hazard trail.',
    tags: ['mobility', 'grid'],
    apply(player) {
      player.perks.push({ id: 'dash-trail', data: {} });
    },
  },
  {
    id: 'pulse-range',
    name: 'Extended Pulse',
    desc: 'Pulse reaches +1 cell.',
    tags: ['damage'],
    apply(player) {
      player.perks.push({ id: 'pulse-range', data: {} });
    },
  },
  {
    id: 'energy-regen',
    name: 'Cycle Sync',
    desc: 'Energy regenerates faster.',
    tags: ['economy'],
    apply(player) {
      player.perks.push({ id: 'energy-regen', data: {} });
    },
  },
  {
    id: 'speed',
    name: 'Clockstep',
    desc: 'Cooldowns tick 10% faster.',
    tags: ['mobility'],
    apply(player) {
      player.perks.push({ id: 'speed', data: {} });
    },
  },
  {
    id: 'shield-on-kill',
    name: 'Echo Shield',
    desc: 'Gain 1 shield for 2 ticks on kill.',
    tags: ['survival'],
    apply(player) {
      player.perks.push({ id: 'shield-on-kill', data: {} });
    },
  },
  {
    id: 'score-mult',
    name: 'Auditor',
    desc: 'Score +25% per kill.',
    tags: ['economy'],
    apply(player) {
      player.perks.push({ id: 'score-mult', data: {} });
    },
  },
  {
    id: 'phase-breach',
    name: 'Breach',
    desc: 'Phase ignores hazards and grants brief invuln.',
    tags: ['mobility', 'survival'],
    apply(player) {
      player.perks.push({ id: 'phase-breach', data: {} });
    },
  },
  {
    id: 'hazard-harmony',
    name: 'Harmony',
    desc: 'Standing on hazards grants +1 energy.',
    tags: ['grid', 'economy'],
    apply(player) {
      player.perks.push({ id: 'hazard-harmony', data: {} });
    },
  },
  {
    id: 'line-charge',
    name: 'Rail Lance',
    desc: 'Pulse deals +1 and stuns line enemies.',
    tags: ['damage', 'control'],
    apply(player) {
      player.perks.push({ id: 'line-charge', data: {} });
    },
  },
  {
    id: 'dash-reset',
    name: 'Skiptrace',
    desc: 'Dash cooldown reduced by 1.',
    tags: ['mobility'],
    apply(player) {
      player.perks.push({ id: 'dash-reset', data: {} });
    },
  },
];

export function draftPerks(rng, count = 3) {
  const picks = [];
  const pool = [...perkPool];
  for (let i = 0; i < count && pool.length; i++) {
    const idx = Math.floor(rng() * pool.length);
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
}
