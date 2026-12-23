import { createEmptyBoard } from '@/game/board';
import { Emitter } from '@/game/emitter';
import type { WsMessage } from '@/game/protocol';
import { type BoardGrid, VISIBLE_HEIGHT } from '@/game/tetris';

/** Latest opponent board the server sent, with their falling piece drawn in. */
export class OpponentView extends Emitter {
  private board: BoardGrid = createEmptyBoard().slice(2, 2 + VISIBLE_HEIGHT);

  getBoard = () => this.board;

  handleMessage = (msg: WsMessage) => {
    const state = msg.payload?.state;
    if (!state?.board) return;

    const full: BoardGrid = state.board.map((row) => row.map((value) => ({ value })));
    const { block, cRow, cCol } = state;
    if (block && cRow !== undefined && cCol !== undefined) {
      block.forEach((row, r) =>
        row.forEach((value, c) => {
          if (value !== 0 && full[cRow + r]?.[cCol + c]) full[cRow + r][cCol + c] = { value };
        }),
      );
    }
    this.board = full.slice(2, 2 + VISIBLE_HEIGHT);
    this.emit();
  };
}
