import { type Look, settings } from '@/game/settings';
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

function draw8bitBlock(fill: Fill, col: number, row: number, value: number, palette: Palette) {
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

function draw8bitGhost(fill: Fill, col: number, row: number) {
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

/** Gameboy look: a cell is 30 units, outlined, with a bevelled square in the middle. */
const GB_CELL = 30;
const GB_INK = '#191919';
const GB_GHOST = '#9fae7a';
const GB_COLORS = [
  '',
  '#dca3ff', // I
  '#ff7666', // O
  '#b2e77d', // T
  '#ffd700', // Z
  '#80ffb4', // L
  '#70b3f5', // S
  '#ff90a0', // J
  '#a9b0a2', // garbage
];

function drawGameboyBlock(fill: Fill, col: number, row: number, value: number) {
  const x = col * GB_CELL;
  const y = row * GB_CELL;
  fill(GB_INK, x, y, 30, 30);
  fill(GB_COLORS[value], x + 1, y + 1, 28, 28);
  fill(HIGHLIGHT, x + 6, y + 6, 18, 2);
  fill(HIGHLIGHT, x + 6, y + 6, 2, 16);
  fill(GB_INK, x + 6, y + 22, 18, 2);
  fill(GB_INK, x + 22, y + 8, 2, 16);
}

function drawGameboyGhost(fill: Fill, col: number, row: number) {
  const x = col * GB_CELL;
  const y = row * GB_CELL;
  fill(GB_GHOST, x + 2, y + 2, 26, 2);
  fill(GB_GHOST, x + 2, y + 26, 26, 2);
  fill(GB_GHOST, x + 2, y + 4, 2, 22);
  fill(GB_GHOST, x + 26, y + 4, 2, 22);
}

type Skin = {
  cell: number;
  background: string;
  drawBlock: (fill: Fill, col: number, row: number, value: number, palette: Palette) => void;
  drawGhost: (fill: Fill, col: number, row: number) => void;
};

const SKINS: Record<Look, Skin> = {
  '8bit': {
    cell: CELL,
    background: '#000000',
    drawBlock: draw8bitBlock,
    drawGhost: draw8bitGhost,
  },
  // Every piece has its own colour here, so both players share one set.
  gameboy: {
    cell: GB_CELL,
    background: '#e1eeb0',
    drawBlock: drawGameboyBlock,
    drawGhost: drawGameboyGhost,
  },
};

function clear(ctx: CanvasRenderingContext2D, background: string) {
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  board: BoardGrid,
  palette: Palette,
  showGhost = true,
) {
  const { cell: size, background, drawBlock, drawGhost } = SKINS[settings.get().look];
  clear(ctx, background);
  const scale = Math.min(
    ctx.canvas.width / (BOARD_WIDTH * size),
    ctx.canvas.height / (VISIBLE_HEIGHT * size),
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
export function drawPiece(
  ctx: CanvasRenderingContext2D,
  piece: Tetromino | 0,
  palette: Palette,
  look = settings.get().look,
) {
  const { cell: size, background, drawBlock } = SKINS[look];
  clear(ctx, background);
  if (!piece) return;

  const rows = TETROMINO_SHAPES[piece].filter((row) => row.some(Boolean));
  const scale = ctx.canvas.width / (5 * size);
  const left = (ctx.canvas.width - rows[0].length * size * scale) / 2;
  const top = (ctx.canvas.height - rows.length * size * scale) / 2;
  const fill = createFill(ctx, scale, left, top);
  rows.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value) drawBlock(fill, c, r, value, palette);
    }),
  );
}
