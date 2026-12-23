import { useSyncExternalStore } from 'react';
import Controls from '@/components/Controls';
import Button from '@/components/ui/Button';
import type { BattleEngine } from '@/game/battle-engine';
import { OPPONENT_PALETTE, PLAYER_PALETTE } from '@/game/renderer';
import type { Tetromino } from '@/game/tetris';
import { useBattleSession } from '@/hooks/useBattleSession';
import BoardCanvas from './BoardCanvas';
import MatchDialog from './MatchDialog';
import PieceBox from './PieceBox';

/** Re-renders only when the selected value changes, not on every tick. */
function useEngine<T extends string | number>(engine: BattleEngine, select: () => T): T {
  return useSyncExternalStore(engine.subscribe, select);
}

function PlayerName({ name, color }: { name: string; color: string }) {
  return (
    <h2 className="mb-2.5 flex items-center gap-2.5 font-pixel text-[22px] leading-7">
      <span className={`size-[15px] ${color}`} />
      {name}
    </h2>
  );
}

function HoldBox({ engine }: { engine: BattleEngine }) {
  const hold = useEngine(engine, engine.getHold);
  return <PieceBox title="Hold" pieces={[hold as Tetromino | 0]} />;
}

function NextBox({ engine }: { engine: BattleEngine }) {
  const first = useEngine(engine, () => engine.getNext(1));
  const second = useEngine(engine, () => engine.getNext(2));
  const third = useEngine(engine, () => engine.getNext(3));
  return <PieceBox title="Next" pieces={[first, second, third]} />;
}

function Clock({ engine }: { engine: BattleEngine }) {
  const seconds = useEngine(engine, engine.getSeconds);
  return (
    <div className="font-pixel">
      <h2 className="text-lg leading-6">Time</h2>
      <p className="text-[32px] leading-10 tabular-nums">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </p>
    </div>
  );
}

export default function MatchScreen({ url }: { url: string }) {
  const session = useBattleSession(url);
  const { engine, opponent, socket } = session;
  const phase = useEngine(engine, engine.getPhase);
  const connection = useSyncExternalStore(socket.subscribe, socket.getStatus);
  const startRefused = useSyncExternalStore(session.subscribe, session.isStartRefused);
  const inMatch = phase === 'playing' || phase === 'paused';

  return (
    <div className="flex flex-wrap items-start justify-center gap-x-[72px] gap-y-8 px-3 py-6 sm:px-8">
      <section aria-label="Your side" className="flex gap-3 sm:gap-5">
        <div className="flex flex-col gap-7">
          <HoldBox engine={engine} />
          <Clock engine={engine} />
          {inMatch && (
            <Button
              tone="surface"
              className="px-0!"
              onClick={phase === 'paused' ? engine.unpause : engine.pause}
            >
              {phase === 'paused' ? 'Resume' : 'Pause'}
            </Button>
          )}
        </div>
        <div>
          <PlayerName name="You" color="bg-you" />
          <BoardCanvas
            source={engine}
            palette={PLAYER_PALETTE}
            label="Your board"
            className="w-(--board-width)"
          >
            <MatchDialog
              phase={phase}
              connection={connection}
              startRefused={startRefused}
              onStart={engine.start}
              onResume={engine.unpause}
            />
          </BoardCanvas>
        </div>
        <NextBox engine={engine} />
      </section>

      <section aria-label="Opponent" className="w-fit">
        <PlayerName name="Opponent" color="bg-opp" />
        <BoardCanvas
          source={opponent}
          palette={OPPONENT_PALETTE}
          label="Opponent's board"
          className="w-[calc(var(--board-width)*0.8)]"
        />
        <Controls className="mt-6 min-w-[252px]" />
      </section>
    </div>
  );
}
