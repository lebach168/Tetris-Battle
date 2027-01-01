import { Link } from '@tanstack/react-router';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import type { BattleEngine } from '@/game/battle-engine';
import type { SocketStatus } from '@/game/socket';
import { useEngine } from '@/hooks/useEngine';
import BoardDialog from './BoardDialog';
import InviteBox from './InviteBox';
import ResultStats from './ResultStats';

/** What sits over the player's board whenever they are not playing. */
export default function MatchDialog({
  engine,
  connection,
  roomId,
  playerId,
  opponentName,
}: {
  engine: BattleEngine;
  connection: SocketStatus;
  roomId: string;
  playerId: string;
  /** Null while the other seat is empty. */
  opponentName: string | null;
}) {
  const phase = useEngine(engine, engine.getPhase);
  const isSyncing = useEngine(engine, engine.isSyncing);
  const winner = useEngine(engine, engine.getWinner);

  if (connection === 'closed' && phase !== 'over') {
    return (
      <BoardDialog title="No connection" text="The game server did not answer.">
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </BoardDialog>
    );
  }
  if (connection === 'connecting' && (phase === 'playing' || phase === 'paused')) {
    return <BoardDialog title="Reconnecting" text="The match goes on meanwhile." />;
  }
  if (phase === 'playing') {
    return isSyncing ? <BoardDialog title="Syncing" text="Catching up with the match." /> : null;
  }
  if (phase === 'paused') {
    return (
      <BoardDialog title="Paused" text="The match is on hold.">
        <Button onClick={engine.unpause}>Resume</Button>
        <Link to="/room" className={buttonClass('ground')}>
          Leave
        </Link>
      </BoardDialog>
    );
  }
  if (phase === 'over') {
    const hasWon = winner === playerId;
    return (
      <BoardDialog
        title={hasWon ? 'You won' : 'You lost'}
        text={`${hasWon ? 'Their' : 'Your'} stack reached the top.`}
      >
        <ResultStats engine={engine} />
        <Link to="/room" className={buttonClass()}>
          Back to rooms
        </Link>
      </BoardDialog>
    );
  }
  if (connection === 'connecting') {
    return <BoardDialog title="Connecting" text="Looking for the game server." />;
  }
  if (opponentName === null) {
    return (
      <BoardDialog title="Waiting" text="Send a friend this room.">
        <InviteBox roomId={roomId} />
      </BoardDialog>
    );
  }
  return (
    <BoardDialog title="Ready?" text={`${opponentName} is here. Either of you can start.`}>
      <Button onClick={engine.start}>Start</Button>
    </BoardDialog>
  );
}
