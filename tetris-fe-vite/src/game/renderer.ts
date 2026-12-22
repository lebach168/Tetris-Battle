import {
  BOARD_WIDTH,
  type BoardGrid,
  TETROMINO_SHAPES,
  type Tetromino,
  VISIBLE_HEIGHT,
} from '@/game/tetris';

/** 8-bit block art. A cell is 20 units: a 17-unit block, then a 3-unit gap. */
const CELL = 20;
const OFFSET = 1;
const BLOCK = 17;

export type Palette = { main: string; alt: string };
export const PLAYER_PALETTE: Palette = { main: '#6888fc', alt: '#58f898' };
export const OPPONENT_PALETTE: Palette = { main: '#fca044', alt: '#f83800' };

const BACKGROUND = '#000000';
const HIGHLIGHT = '#ffffff';
const GARBAGE = '#999999';
const GHOST = '#888888';

/** Fills in cell units, snapped to whole pixels so the blocks stay sharp at any size. */
type Fill = (color: string, x: number, y: number, w: number, h: number) => void;

function createFill(ctx: CanvasRenderingContext2D, scale: number, left = 0, top = 0): Fill {
  return (color, x, y, w, h) => {
    const x0 = Math.round(left + x * scale);
    const y0 = Math.round(top + y * scale);
    ctx.fillStyle = color;
    ctx.fillRect(
      x0,
      y0,
      Math.round(left + (x + w) * scale) - x0,
      Math.round(top + (y + h) * scale) - y0,
    );
  };
}

function drawBlock(fill: Fill, col: number, row: number, value: number, palette: Palette) {
  const x = col * CELL + OFFSET;
  const y = row * CELL + OFFSET;

  // I, O and T: white with a coloured edge
  if (value <= 3) {
    fill(palette.alt, x, y, BLOCK, BLOCK);
    fill(HIGHLIGHT, x + 2, y + 2, BLOCK - 4, BLOCK - 4);
    fill(HIGHLIGHT, x, y, 2, 2);
    return;
  }
  // The rest, garbage included: solid with a pixel glint
  const color = value === 8 ? GARBAGE : value <= 5 ? palette.main : palette.alt;
  fill(color, x, y, BLOCK, BLOCK);
  fill(HIGHLIGHT, x, y, 2, 2);
  fill(HIGHLIGHT, x + 2, y + 2, 4, 2);
  fill(HIGHLIGHT, x + 2, y + 2, 2, 4);
}

function drawGhost(fill: Fill, col: number, row: number) {
  const x = col * CELL + OFFSET;
  const y = row * CELL + OFFSET;
  const end = BLOCK - 2;
  for (const step of [0, 7, 13]) {
    fill(GHOST, x + step, y, 4, 2);
    fill(GHOST, x + step, y + end, 4, 2);
    fill(GHOST, x, y + step, 2, 4);
    fill(GHOST, x + end, y + step, 2, 4);
  }
}

function clear(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  board: BoardGrid,
  palette: Palette,
  showGhost = true,
) {
  clear(ctx);
  const scale = Math.min(
    ctx.canvas.width / (BOARD_WIDTH * CELL),
    ctx.canvas.height / (VISIBLE_HEIGHT * CELL),
  );
  const fill = createFill(ctx, scale);
  board.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell.type === 'ghost') {
        if (showGhost) drawGhost(fill, c, r);
      } else if (cell.value > 0) {
        drawBlock(fill, c, r, cell.value, palette);
      }
    }),
  );
}

/** Draws one piece centred on the canvas. The canvas is five cells wide. */
export function drawPiece(ctx: CanvasRenderingContext2D, piece: Tetromino | 0, palette: Palette) {
  clear(ctx);
  if (!piece) return;

  const rows = TETROMINO_SHAPES[piece].filter((row) => row.some(Boolean));
  const scale = ctx.canvas.width / (5 * CELL);
  const left = (ctx.canvas.width - rows[0].length * CELL * scale) / 2;
  const top = (ctx.canvas.height - rows.length * CELL * scale) / 2;
  const fill = createFill(ctx, scale, left, top);
  rows.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value) drawBlock(fill, c, r, value, palette);
    }),
  );
}
