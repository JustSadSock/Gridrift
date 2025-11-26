let audioCtx;
let masterGain;
let sfxGain;
let musicGain;

const musicOsc = { osc: null, playing: false };

function ensureContext() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  sfxGain = audioCtx.createGain();
  musicGain = audioCtx.createGain();
  sfxGain.connect(masterGain);
  musicGain.connect(masterGain);
  masterGain.connect(audioCtx.destination);
}

export function setupSounds(settings) {
  ensureContext();
  setVolume('master', settings.master);
  setVolume('sfx', settings.sfx);
  setVolume('music', settings.music);
  startMusic();
}

export function setVolume(type, value) {
  if (!audioCtx) return;
  const v = Math.max(0, Math.min(1, value));
  if (type === 'master') masterGain.gain.value = v;
  if (type === 'sfx') sfxGain.gain.value = v;
  if (type === 'music') musicGain.gain.value = v;
}

function blip(freq = 220, duration = 0.08, volume = 0.2) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.frequency.value = freq;
  osc.type = 'square';
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  osc.connect(gain).connect(sfxGain);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function noise(duration = 0.2, volume = 0.15) {
  if (!audioCtx) return;
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  noiseSource.connect(gain).connect(sfxGain);
  noiseSource.start();
}

function startMusic() {
  if (musicOsc.playing) return;
  ensureContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  gain.gain.value = 0.08;
  osc.type = 'triangle';
  osc.frequency.value = 140;
  osc.connect(gain).connect(musicGain);
  osc.start();
  musicOsc.osc = osc;
  musicOsc.playing = true;
}

export function handleEvents(events, settings) {
  if (!events) return;
  events.forEach((ev) => {
    switch (ev.type) {
      case 'player-move':
        blip(320, 0.04, 0.08);
        break;
      case 'player-attack':
        blip(180, 0.1, 0.15);
        break;
      case 'player-dash':
        blip(240, 0.12, 0.18);
        break;
      case 'player-line':
        noise(0.12, 0.1);
        break;
      case 'player-phase':
        blip(500, 0.08, 0.15);
        break;
      case 'enemy-dead':
        blip(90, 0.2, 0.2);
        break;
      case 'hazard-arm':
        blip(600, 0.05, 0.08);
        break;
      case 'wave-start':
        blip(260, 0.2, 0.2);
        break;
      default:
        break;
    }
  });
}
