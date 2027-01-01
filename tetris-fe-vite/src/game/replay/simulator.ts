import { applyBlockOnBoard, countFullRows, findLandingPosition, hasCollision } from '@/game/board';
import { type BoardState, MovementPrediction } from '@/game/prediction';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  type BoardGrid,
  DropSpeed,
  LockDelay,
  type Tetromino,
} from '@/game/tetris';

export const TICKS_PER_SECOND = 30;
const TICK_MS = 1000 / TICKS_PER_SECOND;
const LEVEL = 0;
const GARBAGE = 8;

export type Garbage = { rows: number; gap: number };

/**
 * Plays one player's game tick by tick from recorded inputs. The rules are those of
 * BattleEngine, without its clock, keyboard and network. Garbage lands as on the server.
 */
export class Simulator {
  lines = 0;
  placed = 0;
  isOver = false;

  private readonly prediction = new MovementPrediction();
  private gravityTimer = 0;
  private lockTimer = 0;
  private onGround = false;
  private dropSpeed: number = DropSpeed.DropLevel(LEVEL);

  constructor(pieces: Tetromino[]) {
    this.prediction.applyAction({ type: 'start', payload: { listBlock: pieces } });
  }

  /** Later ticks replace the board rather than change it, so a shallow copy of this is safe. */
  get state(): Readonly<BoardState> {
    return this.prediction.state;
  }

  tick(keys: readonly string[], garbage?: Garbage) {
    if (this.isOver) return;
    if (garbage) this.takeGarbage(garbage);
    if (this.isOver) return;
    this.applyKeys(keys);
    this.advancePiece();
  }

  private takeGarbage({ rows, gap }: Garbage) {
    const state = this.prediction.state;
    const board: BoardGrid = state.board.slice(rows);
    while (board.length < BOARD_HEIGHT) {
      board.push(
        Array.from({ length: BOARD_WIDTH }, (_, col) => ({ value: col === gap ? 0 : GARBAGE })),
      );
    }
    state.board = board;
    state.cRow = Math.max(1, state.cRow - rows);
    this.isOver = hasCollision(board, state.activeBlock!, state.cRow, state.cCol);
  }

  /** Order matters: move, rotate, soft drop, hold, hard drop. */
  private applyKeys(keys: readonly string[]) {
    if (keys.length === 0) return;
    const press = (key: string) =>
      this.prediction.applyAction({ type: 'key_event', payload: { key } });

    if (keys.includes('left')) press('left');
    if (keys.includes('right')) press('right');
    if (keys.includes('rotate')) press('rotate_right');
    else if (keys.includes('rrotate')) press('rotate_left');
    if (keys.includes('down')) this.dropSpeed = DropSpeed.SoftDrop;
    if (keys.includes('downOff')) this.dropSpeed = DropSpeed.DropLevel(LEVEL);
    if (keys.includes('hold')) press('hold');
    if (keys.includes('space')) {
      press('space');
      this.onGround = true;
      this.lockTimer = LockDelay;
    }
  }

  private advancePiece() {
    const state = this.prediction.state;
    const landingRow = findLandingPosition(state.board, state.activeBlock!, state.cRow, state.cCol);

    if (this.onGround) {
      this.lockTimer += TICK_MS;
    } else {
      this.gravityTimer += TICK_MS;
      if (this.gravityTimer >= this.dropSpeed) {
        if (state.cRow < landingRow) {
          this.prediction.applyAction({ type: 'drop' });
          this.gravityTimer -= this.dropSpeed;
        }
        if (state.cRow >= landingRow) this.onGround = true;
      }
    }

    if (!this.onGround) return;
    if (state.cRow < landingRow) {
      this.onGround = false;
      this.lockTimer = 0;
    } else if (this.lockTimer >= LockDelay) {
      this.lockPiece();
    }
  }

  private lockPiece() {
    const state = this.prediction.state;
    const committedBoard = structuredClone(state.board);
    applyBlockOnBoard(committedBoard, state.cRow, state.cCol, state.activeBlock!);
    this.lines += countFullRows(committedBoard);
    this.placed++;
    this.prediction.applyAction({ type: 'commit', payload: { committedBoard } });
    this.isOver = hasCollision(state.board, state.activeBlock!, 0, 4);
    this.onGround = false;
    this.lockTimer = 0;
    this.gravityTimer = 0;
  }
}
