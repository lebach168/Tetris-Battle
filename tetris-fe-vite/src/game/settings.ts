import { Emitter } from '@/game/emitter';

export const ACTIONS = ['left', 'right', 'down', 'space', 'rotate', 'rrotate', 'hold'] as const;
export type Action = (typeof ACTIONS)[number];

export const ACTION_LABELS: Record<Action, string> = {
  left: 'Move left',
  right: 'Move right',
  down: 'Soft drop',
  space: 'Hard drop',
  rotate: 'Rotate',
  rrotate: 'Rotate back',
  hold: 'Hold',
};

export type KeyBindings = Record<Action, string>;

/** How the boards look: 1 is the 8-bit one, 2 the Gameboy one. */
export const LOOKS = ['8bit', 'gameboy'] as const;
export type Look = (typeof LOOKS)[number];

export type Settings = {
  name: string;
  look: Look;
  showGhost: boolean;
  keys: KeyBindings;
};

export const DEFAULT_KEYS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  down: 'ArrowDown',
  space: ' ',
  rotate: 'ArrowUp',
  rrotate: 'z',
  hold: 'c',
};

const DEFAULTS: Settings = {
  name: 'guest',
  look: '8bit',
  showGhost: true,
  keys: DEFAULT_KEYS,
};
const STORAGE_KEY = 'tetris-battle.settings';

/** Escape pauses the game, so it cannot be bound to a move. */
export const PAUSE_KEY = 'Escape';

/** Letters are stored in lower case, so Shift and Caps Lock make no difference. */
export const normalizeKey = (key: string) => (key.length === 1 ? key.toLowerCase() : key);

const KEY_LABELS: Record<string, string> = {
  ' ': 'Space',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Control: 'Ctrl',
};
export const keyLabel = (key: string) =>
  KEY_LABELS[key] ?? (key.length === 1 ? key.toUpperCase() : key);

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { ...DEFAULTS, ...saved, keys: { ...DEFAULT_KEYS, ...saved.keys } };
  } catch {
    return DEFAULTS;
  }
}

class SettingsStore extends Emitter {
  private value = load();

  get = () => this.value;

  update(change: Partial<Settings>) {
    this.value = { ...this.value, ...change };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value));
    } catch {
      // Storage can be blocked. The settings then last until the page closes.
    }
    this.emit();
  }

  /** Binds a key. If another action has it, the two swap, so no action loses its key. */
  bind(action: Action, key: string) {
    const keys = { ...this.value.keys };
    const other = ACTIONS.find((a) => a !== action && keys[a] === key);
    if (other) keys[other] = keys[action];
    keys[action] = key;
    this.update({ keys });
  }
}

export const settings = new SettingsStore();
