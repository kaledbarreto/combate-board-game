import { getSettings } from './settings';

/**
 * Sons do jogo, sintetizados na hora com Web Audio: nada para baixar e nenhuma
 * licença de áudio envolvida.
 */
export type SoundName =
  | 'select'
  | 'move'
  | 'start'
  | 'clash'
  | 'win'
  | 'lose'
  | 'tie'
  | 'defuse'
  | 'explosion'
  | 'victory'
  | 'defeat';

interface Tone {
  at?: number;
  from: number;
  to?: number;
  length: number;
  volume: number;
  type?: OscillatorType;
}

interface Noise {
  at?: number;
  from: number;
  to?: number;
  length: number;
  volume: number;
  filter: BiquadFilterType;
}

const SOUNDS: Record<SoundName, { tones?: Tone[]; noises?: Noise[] }> = {
  select: { tones: [{ from: 620, to: 760, length: 0.07, volume: 0.35, type: 'triangle' }] },
  move: {
    tones: [{ from: 440, to: 200, length: 0.12, volume: 0.7, type: 'triangle' }],
    noises: [{ from: 2200, length: 0.05, volume: 0.35, filter: 'lowpass' }],
  },
  start: {
    tones: [
      { from: 294, length: 0.16, volume: 0.16, type: 'sawtooth' },
      { at: 0.16, from: 392, length: 0.4, volume: 0.18, type: 'sawtooth' },
    ],
    noises: [
      { from: 900, length: 0.09, volume: 0.25, filter: 'lowpass' },
      { at: 0.16, from: 900, length: 0.12, volume: 0.3, filter: 'lowpass' },
    ],
  },
  clash: {
    tones: [
      { from: 2100, to: 1900, length: 0.28, volume: 0.1, type: 'square' },
      { from: 3170, to: 3000, length: 0.2, volume: 0.06, type: 'square' },
      { from: 160, to: 70, length: 0.12, volume: 0.45 },
    ],
    noises: [{ from: 4200, length: 0.09, volume: 0.35, filter: 'highpass' }],
  },
  win: {
    tones: [
      { from: 523, length: 0.12, volume: 0.22, type: 'triangle' },
      { at: 0.1, from: 784, length: 0.25, volume: 0.24, type: 'triangle' },
    ],
  },
  lose: {
    tones: [
      { from: 330, length: 0.14, volume: 0.22, type: 'triangle' },
      { at: 0.12, from: 220, to: 196, length: 0.3, volume: 0.24, type: 'triangle' },
    ],
  },
  tie: {
    tones: [
      { from: 330, length: 0.12, volume: 0.2, type: 'triangle' },
      { at: 0.12, from: 330, length: 0.2, volume: 0.2, type: 'triangle' },
    ],
  },
  defuse: {
    tones: [
      { from: 1250, length: 0.04, volume: 0.16, type: 'square' },
      { at: 0.09, from: 1650, length: 0.04, volume: 0.16, type: 'square' },
      { at: 0.22, from: 660, to: 990, length: 0.25, volume: 0.22, type: 'triangle' },
    ],
  },
  explosion: {
    tones: [{ from: 120, to: 28, length: 0.8, volume: 0.85 }],
    noises: [
      { from: 5000, length: 0.07, volume: 0.5, filter: 'lowpass' },
      { from: 1500, to: 70, length: 1, volume: 0.9, filter: 'lowpass' },
    ],
  },
  victory: {
    tones: [
      { from: 392, length: 0.16, volume: 0.16, type: 'sawtooth' },
      { at: 0.15, from: 523, length: 0.16, volume: 0.16, type: 'sawtooth' },
      { at: 0.3, from: 659, length: 0.16, volume: 0.16, type: 'sawtooth' },
      { at: 0.45, from: 784, length: 0.7, volume: 0.18, type: 'sawtooth' },
      { at: 0.45, from: 523, length: 0.7, volume: 0.12, type: 'sawtooth' },
    ],
  },
  defeat: {
    tones: [
      { from: 294, length: 0.28, volume: 0.2, type: 'triangle' },
      { at: 0.26, from: 262, length: 0.28, volume: 0.2, type: 'triangle' },
      { at: 0.52, from: 220, to: 208, length: 0.8, volume: 0.24, type: 'triangle' },
    ],
  },
};

const ATTACK_S = 0.005;

function envelope(context: BaseAudioContext, output: AudioNode, start: number, length: number, volume: number) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + ATTACK_S);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(output);
  return gain;
}

/** Agenda um som em qualquer contexto de áudio, ao vivo ou offline. */
export function renderSound(context: BaseAudioContext, output: AudioNode, name: SoundName): void {
  const now = context.currentTime;
  const { tones = [], noises = [] } = SOUNDS[name];

  for (const { at = 0, from, to = from, length, volume, type = 'sine' } of tones) {
    const start = now + at;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    oscillator.connect(envelope(context, output, start, length, volume));
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  for (const { at = 0, from, to = from, length, volume, filter: type } of noises) {
    const start = now + at;
    const buffer = context.createBuffer(1, Math.ceil(length * context.sampleRate), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(filter).connect(envelope(context, output, start, length, volume));
    source.start(start);
  }
}

/** Se o navegador demorar mais que isso para liberar o áudio, o som já perdeu a hora. */
const MAX_RESUME_DELAY_MS = 250;

let live: { context: AudioContext; output: GainNode } | null = null;

function connect() {
  if (!live) {
    const context = new AudioContext();
    const limiter = context.createDynamicsCompressor();
    const output = context.createGain();
    output.connect(limiter).connect(context.destination);
    live = { context, output };
  }
  return live;
}

/** Navegadores só liberam áudio depois de um toque; chame em um evento de toque. */
export function unlockSound(): void {
  if (!getSettings().sound || typeof AudioContext === 'undefined') return;
  const { context } = connect();
  if (context.state !== 'running') void context.resume().catch(() => undefined);
}

export function playSound(name: SoundName): void {
  const { sound, volume } = getSettings();
  if (!live || !sound || volume === 0) return;
  const { context, output } = live;
  // Ao quadrado, porque o ouvido não percebe volume de forma linear.
  output.gain.value = (volume / 100) ** 2;
  if (context.state === 'running') {
    renderSound(context, output, name);
    return;
  }
  const asked = performance.now();
  context.resume().then(
    () => {
      if (performance.now() - asked < MAX_RESUME_DELAY_MS) renderSound(context, output, name);
    },
    () => undefined,
  );
}
