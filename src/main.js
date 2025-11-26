import { createLoop } from './loop.js';
import { createInputSystem, bindTouchControls } from './input.js';
import { bindPerkSelection, bindTitleButtons, renderUI } from './render/uiRenderer.js';
import { toggleDebug } from './debug/debugOverlay.js';
import { setVolumes, startMusic, stopMusic } from './sound/soundManager.js';

const input = createInputSystem();
bindTouchControls(input);
const loop = createLoop(input);

bindPerkSelection(loop.choose);
bindTitleButtons({
  start: () => { loop.start(); startMusic(); },
  pause: () => { document.getElementById('pause-screen').classList.remove('hidden'); },
  help: () => { document.getElementById('help-screen').classList.remove('hidden'); },
  resume: () => { document.getElementById('pause-screen').classList.add('hidden'); },
  closeHelp: () => { document.getElementById('help-screen').classList.add('hidden'); },
  title: () => loop.openTitle(),
  restart: () => loop.restart(),
});

// Keyboard meta keys
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && document.getElementById('title-screen').classList.contains('hidden')) {
    if (document.getElementById('perk-panel').classList.contains('hidden')) return;
    const first = document.querySelector('#perk-options .perk-card');
    if (first) first.click();
    document.getElementById('perk-confirm').click();
  }
  if (e.key === 'Enter' && !document.getElementById('title-screen').classList.contains('hidden')) loop.start();
  if (e.key === 'Escape' || e.key === 'p') loop.togglePause();
  if (e.key === 'h') toggleDebug();
});

document.getElementById('vol-master').addEventListener('input', (e) => setVolumes({ master: Number(e.target.value) }));
document.getElementById('vol-sfx').addEventListener('input', (e) => setVolumes({ sfx: Number(e.target.value) }));
document.getElementById('vol-music').addEventListener('input', (e) => setVolumes({ music: Number(e.target.value) }));

document.getElementById('btn-start').addEventListener('click', () => { document.getElementById('title-screen').classList.add('hidden'); renderUI(loop.getState()); });
document.getElementById('btn-resume').addEventListener('click', () => loop.togglePause());
document.getElementById('btn-exit').addEventListener('click', () => loop.openTitle());
document.getElementById('btn-restart').addEventListener('click', () => loop.restart());
document.getElementById('btn-title').addEventListener('click', () => loop.openTitle());

document.getElementById('perk-options').addEventListener('click', (e) => {
  const card = e.target.closest('.perk-card');
  if (!card) return;
  document.querySelectorAll('.perk-card').forEach((c) => c.classList.remove('selected'));
  card.classList.add('selected');
});
document.getElementById('perk-confirm').addEventListener('click', () => {
  const selected = document.querySelector('.perk-card.selected');
  if (selected) loop.choose(selected.dataset.id);
});

// Start loop
loop.tick();
