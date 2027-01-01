import { type ReactNode, useEffect } from 'react';
import Button from '@/components/ui/Button';
import type { BattleEngine } from '@/game/battle-engine';
import { PLAYER_PALETTE } from '@/game/renderer';
import { PAUSE_KEY } from '@/game/settings';
import type { Tetromino } from '@/game/tetris';
import { useEngine } from '@/hooks/useEngine';
import { useSettings } from '@/hooks/useSettings';
import { formatClock } from '@/utils/format';
import BoardCanvas from './BoardCanvas';
import GameboySide from './GameboySide';
import PieceBox from './PieceBox';
import PlayerName from './PlayerName';
import Stat from './Stat';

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
  return <Stat title="Time">{formatClock(seconds)}</Stat>;
}

function Score({ engine }: { engine: BattleEngine }) {
  return <Stat title="Score">{useEngine(engine, engine.getScore)}</Stat>;
}

function Level({ engine }: { engine: BattleEngine }) {
  return <Stat title="Level">{useEngine(engine, engine.getLevel)}</Stat>;
}

function Lines({ engine, goal }: { engine: BattleEngine; goal?: number }) {
  const lines = useEngine(engine, engine.getLines);
  return (
    <Stat title="Lines">
      {lines}
      {goal && <span className="text-lg text-ink-soft">/{goal}</span>}
    </Stat>
  );
}

/** The player's board with everything around it. `children` go over the board. */
export default function PlayerSide({
  engine,
  name,
  goal,
  children,
}: {
  engine: BattleEngine;
  name: string;
  goal?: number;
  children?: ReactNode;
}) {
  const { look } = useSettings();
  const phase = useEngine(engine, engine.getPhase);
  const isPaused = phase === 'paused';

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== PAUSE_KEY || event.repeat) return;
      if (engine.getPhase() === 'playing') engine.pause();
      else if (engine.getPhase() === 'paused') engine.unpause();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [engine]);

  if (look === 'gameboy') {
    return (
      <GameboySide engine={engine} name={name} goal={goal}>
        {children}
      </GameboySide>
    );
  }
  return (
    <section aria-label="Your side" className="flex gap-3 sm:gap-5">
      <div className="flex w-20 shrink-0 flex-col gap-4 sm:w-[108px]">
        <HoldBox engine={engine} />
        <Clock engine={engine} />
        <Score engine={engine} />
        <Level engine={engine} />
        <Lines engine={engine} goal={goal} />
        {(phase === 'playing' || isPaused) && (
          <Button
            tone="surface"
            className="px-0!"
            onClick={isPaused ? engine.unpause : engine.pause}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>
        )}
      </div>
      <div>
        <PlayerName name={name} color="bg-you" />
        <BoardCanvas
          source={engine}
          palette={PLAYER_PALETTE}
          label="Your board"
          className="w-(--board-width)"
        >
          {children}
        </BoardCanvas>
      </div>
      <NextBox engine={engine} />
    </section>
  );
}
