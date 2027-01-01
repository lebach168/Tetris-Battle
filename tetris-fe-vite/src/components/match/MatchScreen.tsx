import { useState, useSyncExternalStore } from 'react';
import { matchUrl } from '@/api/rooms';
import Controls from '@/components/Controls';
import { displayName, getPlayerId } from '@/game/player';
import type { PlayerStatus } from '@/game/protocol';
import { OPPONENT_PALETTE } from '@/game/renderer';
import { useBattleSession } from '@/hooks/useBattleSession';
import { useEngine } from '@/hooks/useEngine';
import { useRooms } from '@/hooks/useRooms';
import { useSettings } from '@/hooks/useSettings';
import BoardCanvas from './BoardCanvas';
import MatchDialog from './MatchDialog';
import PlayerName from './PlayerName';
import PlayerSide from './PlayerSide';

const STATUS_NOTES: Record<PlayerStatus, string | undefined> = {
  here: undefined,
  away: 'Away',
  disconnected: 'Offline',
};

export default function MatchScreen({ roomId }: { roomId: string }) {
  const { look } = useSettings();
  const [playerId] = useState(getPlayerId);
  const { engine, opponent, socket } = useBattleSession(matchUrl(roomId, playerId));
  const phase = useEngine(engine, engine.getPhase);
  const connection = useSyncExternalStore(socket.subscribe, socket.getStatus);

  // The server does not announce who joins before a match, so ask the room list.
  const { rooms } = useRooms();
  const players = rooms?.find((room) => room.id === roomId)?.players ?? [];
  const opponentId = players.find((id) => id !== playerId);
  const opponentName = opponentId ? displayName(opponentId) : null;
  const opponentStatus = useSyncExternalStore(opponent.subscribe, opponent.getStatus);

  return (
    <div className="flex flex-wrap items-start justify-center gap-x-[72px] gap-y-8 px-3 py-6 sm:px-8">
      <PlayerSide engine={engine} name={displayName(playerId)}>
        <MatchDialog
          engine={engine}
          connection={connection}
          roomId={roomId}
          playerId={playerId}
          opponentName={opponentName}
        />
      </PlayerSide>

      <section aria-label="Opponent" className="w-fit">
        <PlayerName
          name={opponentName ?? 'Opponent'}
          color="bg-opp"
          note={phase === 'playing' ? STATUS_NOTES[opponentStatus] : undefined}
        />
        <BoardCanvas
          source={opponent}
          palette={OPPONENT_PALETTE}
          label="Opponent's board"
          className="w-[calc(var(--board-width)*0.8)]"
        />
        <Controls
          className={`mt-4 min-w-[252px] gap-y-1.5 ${look === 'gameboy' ? 'sm:hidden' : ''}`}
        />
      </section>
    </div>
  );
}
