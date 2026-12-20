// Retro UI sounds ported from BotBot — served from /sounds/*.wav

export type SoundName =
  | 'click'
  | 'hover'
  | 'minimize'
  | 'maximize'
  | 'close'
  | 'ding'
  | 'error'
  | 'tada'
  | 'startup';

const VOLUMES: Record<SoundName, number> = {
  click: 0.5,
  hover: 0.12,
  minimize: 0.5,
  maximize: 0.5,
  close: 0.55,
  ding: 0.5,
  error: 0.5,
  tada: 0.55,
  startup: 0.5,
};

export const SOUND_FILES: readonly SoundName[] = [
  'click',
  'hover',
  'minimize',
  'maximize',
  'close',
  'ding',
  'error',
  'tada',
  'startup',
];

const cache = new Map<SoundName, HTMLAudioElement>();
const storageKey = 'ratum-sound';

/** Explicit on/off choice, persisted. Null when the user never chose. */
export function soundPreference(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw === null ? null : raw === '1';
  } catch {
    return null;
  }
}

export function setSoundPreference(on: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, on ? '1' : '0');
  } catch {
    /* private mode: choice lasts the session */
  }
}

export function soundOn(): boolean {
  const preference = soundPreference();
  if (preference !== null) return preference;
  return true;
}

export function soundEnabled(): boolean {
  return soundOn();
}

function audioFor(name: SoundName): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined')
    return null;
  const hit = cache.get(name);
  if (hit) return hit;
  const el = new Audio(`/sounds/${name}.wav`);
  el.preload = 'auto';
  el.volume = VOLUMES[name];
  cache.set(name, el);
  return el;
}

export function playSound(name: SoundName): void {
  try {
    if (!soundEnabled()) return;
    const el = audioFor(name);
    if (!el) return;
    el.currentTime = 0;
    void el.play().catch(() => {
      /* autoplay rules or missing file: stay silent */
    });
  } catch {
    /* never break the UI over a blip */
  }
}

let lastHover = 0;

/** Quiet hover tick, throttled so sweeps across controls stay subtle. */
export function playHover(): void {
  const now = Date.now();
  if (now - lastHover < 80) return;
  lastHover = now;
  playSound('hover');
}
