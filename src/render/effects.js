const layer = document.getElementById('effects-layer');

export function renderEffects(state, events = [], lerp = 0) {
  if (!layer) return;
  layer.innerHTML = '';
  events.forEach((ev) => {
    if (ev.type === 'player-dash') {
      const trail = document.createElement('div');
      trail.className = 'effect dash';
      trail.style.setProperty('--x', ev.to.x);
      trail.style.setProperty('--y', ev.to.y);
      layer.appendChild(trail);
      setTimeout(() => trail.remove(), 300);
    }
    if (ev.type === 'player-line') {
      const wave = document.createElement('div');
      wave.className = `effect pulse dir-${ev.dir}`;
      layer.appendChild(wave);
      setTimeout(() => wave.remove(), 300);
    }
  });
}
