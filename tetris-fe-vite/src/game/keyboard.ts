import type { InputBuffer } from '@/game/protocol';

const KEY_DOWN: Record<string, keyof InputBuffer> = {
  ' ': 'space',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'rotate',
  z: 'rrotate',
  c: 'hold',
};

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
  const onKeyDown = (event: KeyboardEvent) => {
    const input = KEY_DOWN[event.key];
    if (!input) return;
    // Stop Space and the arrows from scrolling the page or pressing a focused button.
    if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    buffer[input] = true;
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') buffer.downOff = true;
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  return () => {
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('keyup', onKeyUp);
    clearInputBuffer(buffer);
  };
}
