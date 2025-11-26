const overlay = document.getElementById('debug-overlay');

export function updateDebug(state, events = []) {
  if (!overlay) return;
  if (!state.settings.debug) {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');
  const lines = [
    `tick: ${state.tick}`,
    `wave: ${state.wave}`,
    `enemies: ${state.enemies.length}`,
    `player: ${state.players[0]?.x},${state.players[0]?.y}`,
    `events: ${events?.length || 0}`,
    `last tick: ${state.lastTickDuration.toFixed(2)}ms`,
  ];
  overlay.innerText = lines.join('\n');
}
