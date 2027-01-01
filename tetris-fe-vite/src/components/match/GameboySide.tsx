import { type ReactNode, useCallback } from 'react';
import type { BattleEngine } from '@/game/battle-engine';
import { drawPiece, PLAYER_PALETTE } from '@/game/renderer';
import { ReverseTetrominoMap, type Tetromino } from '@/game/tetris';
import { useControls } from '@/hooks/useControls';
import { useEngine } from '@/hooks/useEngine';
import BoardCanvas from './BoardCanvas';
import GameCanvas from './GameCanvas';

/*
 * Look after "Gameboy Tetris Clone", day 73 of AsmrProg-YT/100-days-of-javascript.
 * Inside a panel, one spacing unit is one pixel of that 600 pixel wide original.
 */
const PANEL = 'gameboy-panel flex w-150 shrink-0 flex-col items-center bg-[#191919]';
const LABEL = 'block text-center text-[length:--spacing(24)] leading-[0.95]';
const VALUE = 'block pr-20 text-right text-[length:--spacing(24)] leading-[0.95] tabular-nums';

const noUpdates = () => () => {};

/** A pale box with a line drawn just inside its edge. */
function Box({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`w-130 rounded-[--spacing(5)] bg-surface p-3.5 ${className}`}>
      <div className="h-full overflow-hidden rounded-[--spacing(5)] border-[length:--spacing(3)] border-line">
        {children}
      </div>
    </div>
  );
}

function StatBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box className="h-60">
      <h2 className={LABEL}>{label}</h2>
      <p className={VALUE}>{children}</p>
    </Box>
  );
}

function Score({ engine }: { engine: BattleEngine }) {
  const score = useEngine(engine, engine.getScore);
  return (
    <div className="relative mt-20 h-90 w-full">
      <div className="absolute inset-x-0 top-20 h-70 bg-surface">
        <div className="absolute inset-x-0 top-5 h-20 bg-line" />
        <div className="absolute inset-x-0 top-30 h-4 bg-line" />
        <p className={`${VALUE} absolute inset-x-0 top-34 pr-30!`}>{score}</p>
        <div className="absolute inset-x-0 top-60 h-4 bg-line" />
      </div>
      <Box className="absolute top-0 left-10 h-35">
        <h2 className={LABEL}>Score</h2>
      </Box>
    </div>
  );
}

function Piece({ piece }: { piece: Tetromino | 0 }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawPiece(ctx, piece, PLAYER_PALETTE),
    [piece],
  );
  return (
    <GameCanvas
      draw={draw}
      subscribe={noUpdates}
      label={ReverseTetrominoMap[piece] ?? 'empty'}
      className="mx-auto h-66 w-115"
    />
  );
}

function Hold({ engine }: { engine: BattleEngine }) {
  const hold = useEngine(engine, engine.getHold) as Tetromino | 0;
  return (
    <Box>
      <h2 className={LABEL}>Hold</h2>
      <Piece piece={hold} />
    </Box>
  );
}

function Next({ engine }: { engine: BattleEngine }) {
  const first = useEngine(engine, () => engine.getNext(1));
  const second = useEngine(engine, () => engine.getNext(2));
  const third = useEngine(engine, () => engine.getNext(3));
  return (
    <Box>
      <h2 className={LABEL}>Next</h2>
      {[first, second, third].map((piece, i) => (
        <Piece key={i} piece={piece} />
      ))}
    </Box>
  );
}

function Time({ engine }: { engine: BattleEngine }) {
  const seconds = useEngine(engine, engine.getSeconds);
  return (
    <StatBox label="Time">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </StatBox>
  );
}

function ControlList() {
  return (
    <ul
      aria-label="Controls"
      className="hidden w-130 text-[length:--spacing(14)] leading-[1.6] text-white sm:block"
    >
      {useControls().map(([key, action]) => (
        <li key={action} className="flex justify-between gap-4 whitespace-nowrap">
          <span>{action}</span>
          <span>{key}</span>
        </li>
      ))}
    </ul>
  );
}

/** Style 2 of the player's side: one console with the board between two dark panels. */
export default function GameboySide({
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
  const phase = useEngine(engine, engine.getPhase);
  const level = useEngine(engine, engine.getLevel);
  const lines = useEngine(engine, engine.getLines);
  const isPaused = phase === 'paused';

  return (
    <section
      aria-label="Your side"
      data-look="gameboy"
      className="gameboy flex w-fit border-[3px] border-line font-pixel text-ink"
    >
      <div className={`${PANEL} gap-16 py-20`}>
        <h2 className="w-130 truncate text-center text-[length:--spacing(20)] leading-[1.2] text-white">
          {name}
        </h2>
        <Hold engine={engine} />
        <Time engine={engine} />
        <ControlList />
        {(phase === 'playing' || isPaused) && (
          <button
            type="button"
            className="mt-auto w-130 cursor-pointer rounded-[--spacing(5)] bg-surface py-6 text-[length:--spacing(20)] leading-[1.2] hover:bg-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={isPaused ? engine.unpause : engine.pause}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        )}
      </div>
      <BoardCanvas
        source={engine}
        palette={PLAYER_PALETTE}
        label="Your board"
        className="w-(--board-width)"
        framed={false}
      >
        {children}
      </BoardCanvas>
      <div className={`${PANEL} gap-10 pb-10`}>
        <Score engine={engine} />
        <div className="mt-auto" />
        <StatBox label="Level">{level}</StatBox>
        <StatBox label="Lines">
          {lines}
          {goal && `/${goal}`}
        </StatBox>
        <div className="mt-auto" />
        <Next engine={engine} />
      </div>
    </section>
  );
}
