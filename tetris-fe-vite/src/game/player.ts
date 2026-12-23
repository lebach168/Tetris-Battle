import { settings } from '@/game/settings';

/** The server takes ids of at most 15 bytes: the name, "_", and a 4 character tag. */
export const MAX_NAME_BYTES = 10;

const TAG_KEY = 'tetris-battle.tag';
const CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

let memoryTag = '';

/** Keeps two players with the same name apart. It belongs to the tab, not the browser. */
function getTag(): string {
  try {
    memoryTag ||= sessionStorage.getItem(TAG_KEY) ?? '';
  } catch {
    // Storage can be blocked. The tag then lasts until the page closes.
  }
  if (!memoryTag) {
    for (let i = 0; i < 4; i++) {
      memoryTag += CHARACTERS.charAt(Math.floor(Math.random() * CHARACTERS.length));
    }
    try {
      sessionStorage.setItem(TAG_KEY, memoryTag);
    } catch {
      // As above.
    }
  }
  return memoryTag;
}

export const getPlayerId = () => `${settings.get().name}_${getTag()}`;

export const displayName = (playerId: string) => playerId.replace(/_[a-z0-9]{4}$/, '');

/** Cuts a name down to what the server accepts, without splitting a character. */
export function fitName(name: string): string {
  const encoder = new TextEncoder();
  let fitted = '';
  for (const char of name) {
    if (encoder.encode(fitted + char).length > MAX_NAME_BYTES) break;
    fitted += char;
  }
  return fitted;
}
