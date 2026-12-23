import { useCallback, useEffect, useState } from 'react';
import { listRooms, type Room } from '@/api/rooms';

const REFRESH_MS = 2000;

/** The server's room list, kept fresh by polling. `rooms` is null until the first answer. */
export function useRooms() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setRooms(await listRooms());
      setIsOffline(false);
    } catch {
      setIsOffline(true);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      await refresh();
      if (!stopped) timer = setTimeout(poll, REFRESH_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [refresh]);

  return { rooms, isOffline, refresh };
}
