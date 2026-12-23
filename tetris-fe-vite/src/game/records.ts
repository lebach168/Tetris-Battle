const STORAGE_KEY = 'tetris-battle.solo-best';

/** Best 40 line time in milliseconds, kept in this browser. */
export function getSoloBest(): number | null {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

/** Returns true when the time is a new best. */
export function saveSoloTime(ms: number): boolean {
  const best = getSoloBest();
  if (best !== null && ms >= best) return false;
  try {
    localStorage.setItem(STORAGE_KEY, String(ms));
  } catch {
    // Storage can be blocked. The time still shows on the result screen.
  }
  return true;
}

export function formatTime(ms: number): string {
  const tenths = Math.floor(ms / 100);
  const seconds = Math.floor(tenths / 10);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${tenths % 10}`;
}
