import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import Panel from '@/components/ui/Panel';
import type { BattlePhase } from '@/game/battle-engine';
import type { SocketStatus } from '@/game/socket';

function Dialog({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-3">
      <Panel className="w-full max-w-[244px]">
        <div className="flex flex-col gap-3 text-center" role="status">
          <h2 className="font-pixel text-3xl">{title}</h2>
          <p className="text-[15px]">{text}</p>
          {children}
        </div>
      </Panel>
    </div>
  );
}

/** What sits over the player's board whenever they are not playing. */
export default function MatchDialog({
  phase,
  connection,
  startRefused,
  onStart,
  onResume,
}: {
  phase: BattlePhase;
  connection: SocketStatus;
  startRefused: boolean;
  onStart: () => void;
  onResume: () => void;
}) {
  if (phase === 'playing') return null;
  if (phase === 'paused') {
    return (
      <Dialog title="Paused" text="The match is on hold.">
        <Button onClick={onResume}>Resume</Button>
      </Dialog>
    );
  }
  if (phase === 'over') {
    return (
      <Dialog title="Game over" text="Your stack reached the top.">
        <Link to="/room" className={buttonClass()}>
          Back to rooms
        </Link>
      </Dialog>
    );
  }
  if (connection === 'connecting') {
    return <Dialog title="Connecting" text="Looking for the game server." />;
  }
  if (connection === 'closed') {
    return (
      <Dialog title="No connection" text="The game server did not answer.">
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </Dialog>
    );
  }
  return (
    <Dialog
      title={startRefused ? 'Waiting' : 'Ready?'}
      text={
        startRefused
          ? 'The match needs two players. Start again once someone joins.'
          : 'Either player can start the match.'
      }
    >
      <Button onClick={onStart}>Start</Button>
    </Dialog>
  );
}
