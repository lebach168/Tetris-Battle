import { useSyncExternalStore } from 'react';
import type { BattleEngine } from '@/game/battle-engine';

/** Re-renders only when the selected value changes, not on every tick. */
export function useEngine<T extends string | number | boolean | null>(engine: BattleEngine, select: () => T): T {
  return useSyncExternalStore(engine.subscribe, select);
}
