// Minimal sound manager stub with file references for future assets
const sounds = {
  move: 'assets/sfx/move01.mp3', // short percussive blip, low-passed
  attack: 'assets/sfx/attack01.mp3', // sharp click with slight reverb
  hit: 'assets/sfx/hit01.mp3', // metallic thud
  dash: 'assets/sfx/dash01.mp3', // filtered noise swoosh
  ability: 'assets/sfx/ability01.mp3', // synthetic chirp
  enemyDown: 'assets/sfx/enemyDown01.mp3', // muted crunch
  perk: 'assets/sfx/perk01.mp3', // upward plink arpeggio
  waveStart: 'assets/sfx/waveStart01.mp3', // distant drum hit
  music: 'assets/music/loop01.mp3', // minimal ambient loop
};

const pool = new Map();
let master = 0.8;
let sfx = 0.9;
let music = 0.5;
let musicEl;

function load(key) {
  if (pool.has(key)) return pool.get(key);
  const audio = new Audio(sounds[key]);
  audio.volume = master * (key === 'music' ? music : sfx);
  pool.set(key, audio);
  return audio;
}

export function playEffect(key) {
  if (!sounds[key]) return;
  const audio = load(key).cloneNode();
  audio.volume = master * (key === 'music' ? music : sfx);
  audio.play().catch(() => {});
}

export function startMusic() {
  if (!sounds.music) return;
  if (!musicEl) {
    musicEl = load('music');
    musicEl.loop = true;
  }
  musicEl.volume = master * music;
  musicEl.play().catch(() => {});
}

export function stopMusic() { if (musicEl) musicEl.pause(); }

export function setVolumes({ master: m = master, sfx: s = sfx, music: mu = music }) {
  master = m; sfx = s; music = mu;
  pool.forEach((audio, key) => {
    audio.volume = master * (key === 'music' ? music : sfx);
  });
}
