import {
  applyBlockOnBoard,
  clearLines,
  countFullRows,
  createEmptyBoard,
  findLandingPosition,
  generateBlocks_7bag,
  hasCollision,
  rotateRight,
} from '@/game/board';
import { Emitter } from '@/game/emitter';
import {
  type Block,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  type BoardGrid,
  TETROMINO_SHAPES,
  VISIBLE_HEIGHT,
} from '@/game/tetris';

const STEP_MS = 90;
const SPAWN_COL = 4;
const PIECES_ALREADY_DOWN = 16;

const copyBoard = (board: BoardGrid): BoardGrid => board.map((row) => row.slice());

/** Lower is better: tall, bumpy boards with covered holes score worst. */
function rate(board: BoardGrid): number {
  const lines = countFullRows(board);
  const heights: number[] = [];
  let holes = 0;
  for (let c = 0; c < BOARD_WIDTH; c++) {
    let height = 0;
    for (let r = 0; r < BOARD_HEIGHT; r++) {
      const filled = board[r][c].value !== 0;
      if (filled && height === 0) height = BOARD_HEIGHT - r;
      if (!filled && height > 0) holes++;
    }
    heights.push(height);
  }
  const total = heights.reduce((sum, h) => sum + h, 0);
  const bumps = heights.slice(1).reduce((sum, h, i) => sum + Math.abs(h - heights[i]), 0);
  return total * 0.51 + holes * 0.8 + bumps * 0.18 - lines * 0.76;
}

/** The board on the home page, which plays by itself. */
export class DemoBoard extends Emitter {
  private board = createEmptyBoard();
  private queue = generateBlocks_7bag(7);
  private block!: Block;
  private row = 0;
  private col = SPAWN_COL;
  private turnsLeft = 0;
  private targetCol = SPAWN_COL;
  private visible: BoardGrid = [];

  constructor() {
    super();
    this.spawn();
    for (let i = 0; i < PIECES_ALREADY_DOWN; i++) {
      while (!this.step());
    }
    this.updateVisible();
  }

  getBoard = () => this.visible;

  play = () => {
    const timer = setInterval(() => {
      this.step();
      this.updateVisible();
      this.emit();
    }, STEP_MS);
    return () => clearInterval(timer);
  };

  /** One turn, one sideways move, or one row down. Returns true when the piece landed. */
  private step(): boolean {
    if (this.turnsLeft > 0) {
      this.block = { ...this.block, shape: rotateRight(this.block.shape) };
      this.turnsLeft--;
      return false;
    }
    const nextCol = this.col + Math.sign(this.targetCol - this.col);
    if (nextCol !== this.col && !hasCollision(this.board, this.block, this.row, nextCol)) {
      this.col = nextCol;
      return false;
    }
    if (!hasCollision(this.board, this.block, this.row + 1, this.col)) {
      this.row++;
      return false;
    }
    applyBlockOnBoard(this.board, this.row, this.col, this.block);
    clearLines(this.board);
    this.spawn();
    return true;
  }

  private spawn() {
    if (this.queue.length === 0) this.queue = generateBlocks_7bag(7);
    const type = this.queue.shift()!;
    this.block = { type, shape: TETROMINO_SHAPES[type], form: 0 };
    this.row = 0;
    this.col = SPAWN_COL;
    if (hasCollision(this.board, this.block, this.row, this.col)) this.board = createEmptyBoard();
    this.aim();
  }

  private aim() {
    let best = Infinity;
    let shape = this.block.shape;
    for (let turns = 0; turns < 4; turns++) {
      const block = { ...this.block, shape };
      for (let col = -2; col < BOARD_WIDTH; col++) {
        if (hasCollision(this.board, block, 0, col)) continue;
        const board = copyBoard(this.board);
        applyBlockOnBoard(board, findLandingPosition(board, block, 0, col), col, block);
        const score = rate(board);
        if (score < best) {
          best = score;
          this.turnsLeft = turns;
          this.targetCol = col;
        }
      }
      shape = rotateRight(shape);
    }
  }

  private updateVisible() {
    const board = copyBoard(this.board);
    applyBlockOnBoard(board, this.row, this.col, this.block);
    this.visible = board.slice(2, 2 + VISIBLE_HEIGHT);
  }
}
