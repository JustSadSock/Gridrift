const overlay = document.getElementById('debug-overlay');
let enabled = false;

export function toggleDebug(on) {
  enabled = on ?? !enabled;
  overlay.classList.toggle('hidden', !enabled);
}

export function updateDebug(state) {
  if (!enabled) return;
  const player = state.players[0];
  overlay.innerHTML = `Tick: ${state.tick}<br>Player: (${player.x},${player.y}) HP:${player.hp.toFixed(1)}<br>Enemies:${state.enemies.length}<br>Last input:${JSON.stringify(state.lastInput)}<br>Tick ms:${state.lastTickDuration.toFixed(2)}`;
}
