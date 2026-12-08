/**
 * Short alert sounds a message can play as it appears, drawn with Web Audio
 * so no sound files ship. Browsers keep audio silent until the visitor has
 * interacted with the page; `playAlertSound` tries, and gives up quietly.
 */

export const ALERT_SOUNDS = ['pop', 'ping', 'ding', 'chime', 'zip', 'bong', 'knock'] as const;
export type AlertSound = (typeof ALERT_SOUNDS)[number];

export const ALERT_SOUND_LABELS: Record<AlertSound, string> = {
  pop: 'Pop',
  ping: 'Ping',
  ding: 'Ding',
  chime: 'Chime',
  zip: 'Zip',
  bong: 'Bong',
  knock: 'Knock',
};

export function isAlertSound(value: unknown): value is AlertSound {
  return typeof value === 'string' && (ALERT_SOUNDS as readonly string[]).includes(value);
}

/** One tone: a frequency glide over `length` seconds, starting `at` seconds in. */
interface Tone {
  type: OscillatorType;
  from: number;
  to: number;
  at: number;
  length: number;
  volume: number;
}

const TONES: Record<AlertSound, Tone[]> = {
  pop: [{ type: 'sine', from: 420, to: 1200, at: 0, length: 0.09, volume: 0.35 }],
  ping: [{ type: 'sine', from: 1760, to: 1760, at: 0, length: 0.45, volume: 0.22 }],
  ding: [
    { type: 'sine', from: 1320, to: 1320, at: 0, length: 0.7, volume: 0.22 },
    { type: 'sine', from: 2640, to: 2640, at: 0, length: 0.35, volume: 0.06 },
  ],
  chime: [
    { type: 'sine', from: 1046, to: 1046, at: 0, length: 0.35, volume: 0.18 },
    { type: 'sine', from: 1568, to: 1568, at: 0.12, length: 0.55, volume: 0.18 },
  ],
  zip: [{ type: 'triangle', from: 300, to: 2200, at: 0, length: 0.16, volume: 0.18 }],
  bong: [
    { type: 'sine', from: 220, to: 210, at: 0, length: 1.1, volume: 0.35 },
    { type: 'sine', from: 440, to: 430, at: 0, length: 0.6, volume: 0.08 },
  ],
  knock: [
    { type: 'triangle', from: 180, to: 90, at: 0, length: 0.07, volume: 0.4 },
    { type: 'triangle', from: 180, to: 90, at: 0.14, length: 0.07, volume: 0.4 },
  ],
};

let context: AudioContext | null = null;

export function playAlertSound(sound: AlertSound | null | undefined): void {
  if (!sound || !isAlertSound(sound)) return;
  try {
    const Context =
      globalThis.AudioContext ??
      (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    context ??= new Context();
    const audio = context;
    if (audio.state === 'suspended') void audio.resume().catch(() => undefined);
    const now = audio.currentTime + 0.01;
    for (const tone of TONES[sound]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = now + tone.at;
      const end = start + tone.length;
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.from, start);
      if (tone.to !== tone.from) osc.frequency.exponentialRampToValueAtTime(tone.to, end);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(tone.volume, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  } catch {
    // Sound is a flourish; a browser that refuses it shows the message silently.
  }
}
