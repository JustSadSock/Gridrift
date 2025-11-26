import { flashCell } from './domRenderer.js';

export function updateEffects(state) {
  state.effects.forEach((e) => {
    if (e.type === 'hit') flashCell(e.x, e.y, 'damage');
  });
}
