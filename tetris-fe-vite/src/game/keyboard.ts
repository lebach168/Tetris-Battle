import type { InputBuffer } from '@/game/protocol';
import { ACTIONS, normalizeKey, settings } from '@/game/settings';

export function createInputBuffer(): InputBuffer {
  return {
    left: false,
    right: false,
    rotate: false,
    rrotate: false,
    down: false,
    downOff: false,
    space: false,
    hold: false,
  };
}

export function clearInputBuffer(buffer: InputBuffer) {
  for (const key of Object.keys(buffer)) buffer[key as keyof InputBuffer] = false;
}

/** Writes key presses into the buffer until the returned function is called. */
export function listenToKeyboard(buffer: InputBuffer): () => void {
  const { keys } = settings.get();
  const actionFor = new Map(ACTIONS.map((action) => [keys[action], action]));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = actionFor.get(normalizeKey(event.key));
    if (!action) return;
    // Stop game keys from scrolling the page or pressing a focused button.
    event.preventDefault();
    if (event.repeat) return;
    buffer[action] = true;
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (normalizeKey(event.key) === keys.down) buffer.downOff = true;
  };
  // The key goes up in another window, where we never hear about it.
  const onBlur = () => {
    buffer.downOff = true;
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  return () => {
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    clearInputBuffer(buffer);
  };
}
