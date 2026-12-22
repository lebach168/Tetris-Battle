import { useEffect, useState } from 'react';
import { BattleSession } from '@/game/battle-session';

/** One session per mounted match. Remount with a new key to change the url. */
export function useBattleSession(url: string): BattleSession {
  const [session] = useState(() => new BattleSession(url));
  useEffect(() => session.open(), [session]);
  return session;
}
