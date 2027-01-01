import { applyBlockOnBoard } from '@/game/board';
import type { BoardState } from '@/game/prediction';
import type { Attack } from '@/game/replay/replay-player';
import { type Garbage, Simulator } from '@/game/replay/simulator';
import type { ReplayTrack } from '@/game/replay/types';
import { BOARD_HEIGHT, type BoardGrid, type Tetromino, VISIBLE_HEIGHT } from '@/game/tetris';

type Snapshot = {
  state: BoardState;
  lines: number;
  /** Rows from the floor to the top of the stack, without the falling piece. */
  height: number;
  isOver: boolean;
};

function stackHeight(board: BoardGrid): number {
  const top = board.findIndex((row) => row.some((cell) => cell.value !== 0));
  return top < 0 ? 0 : BOARD_HEIGHT - top;
}

/** Runs the whole game once and keeps every tick, so that any moment can be shown at once. */
function record(track: ReplayTrack, frames: number): Snapshot[] {
  const simulator = new Simulator(track.pieces);
  const keysAt = new Map(track.inputs.map(({ frame, keys }) => [frame, keys]));
  const garbageAt = new Map<number, Garbage>(track.garbage.map((item) => [item.frame, item]));

  const snapshots: Snapshot[] = [];
  for (let frame = 0; frame <= frames; frame++) {
    if (frame > 0) simulator.tick(keysAt.get(frame) ?? [], garbageAt.get(frame));
    const previous = snapshots.at(-1);
    const { board } = simulator.state;
    snapshots.push({
      state: { ...simulator.state },
      lines: simulator.lines,
      height: previous?.state.board === board ? previous.height : stackHeight(board),
      isOver: simulator.isOver,
    });
  }
  return snapshots;
}

/** One player's half of a replay, read at the frame the player is on. */
export class PlaybackSide {
  readonly subscribe: (listener: () => void) => () => void;
  private readonly snapshots: Snapshot[];
  private readonly attacks: Attack[];
  private readonly getFrame: () => number;

  constructor(
    track: ReplayTrack,
    frames: number,
    attacks: Attack[],
    clock: { getFrame: () => number; subscribe: (listener: () => void) => () => void },
  ) {
    this.snapshots = record(track, frames);
    this.attacks = attacks;
    this.getFrame = clock.getFrame;
    this.subscribe = clock.subscribe;
  }

  private get now(): Snapshot {
    return this.snapshots[this.getFrame()];
  }

  getBoard = (): BoardGrid => {
    const { board, activeBlock, cRow, cCol } = this.now.state;
    const copy = board.map((row) => row.slice());
    if (activeBlock && !this.now.isOver) applyBlockOnBoard(copy, cRow, cCol, activeBlock);
    return copy.slice(2, 2 + VISIBLE_HEIGHT);
  };
  getHold = () => this.now.state.holdBlock as Tetromino | 0;
  getNext = (n: number): Tetromino | 0 => {
    const { listBlock, blockIndex } = this.now.state;
    return listBlock?.[blockIndex + n] ?? 0;
  };
  getLines = () => this.now.lines;
  getSent = () =>
    this.attacks.reduce((sum, { frame, rows }) => (frame <= this.getFrame() ? sum + rows : sum), 0);

  /** The tallest the stack got in each of `count` equal slices of the match. */
  getHeights(count: number): number[] {
    const heights = Array<number>(count).fill(0);
    this.snapshots.forEach(({ height }, frame) => {
      const slice = Math.min(count - 1, Math.floor((frame / this.snapshots.length) * count));
      heights[slice] = Math.max(heights[slice], height);
    });
    return heights;
  }
}
