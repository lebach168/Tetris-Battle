import type { FrameHistory } from '@/game/battle-engine';
import { getTetrominoTypeFromShape } from '@/game/board';
import type { BoardState } from '@/game/prediction';
import type { WsMessage } from '@/game/protocol';
import type { Cell, Tetromino } from '@/game/tetris';

/**
 * Helpers for reconciling against a full server snapshot ('server-state').
 * The backend does not send that message yet, so nothing calls these today.
 */
export type ServerState = {
  frame: number;
  boardState: BoardState;
  gravityTime: number;
  lockTime: number;
  onGround: boolean;
  confirmed: boolean;
};

export function parseServerState(msg: WsMessage, listBlock?: Tetromino[]): ServerState {
  const { state, latestFrame } = msg.payload as unknown as {
    state: {
      board: number[][];
      block: number[][];
      bForm: number;
      cRow: number;
      cCol: number;
      canHold: boolean;
      holdBlock: number;
      blockIndex: number;
      accumulator: number;
      lockTime: number;
      onGround: boolean;
    };
    latestFrame: number;
  };

  return {
    frame: latestFrame,
    gravityTime: state.accumulator,
    lockTime: state.lockTime,
    onGround: state.onGround,
    confirmed: false,
    boardState: {
      board: state.board.map((row) =>
        row.map((cell) => ({ value: cell, type: cell.toString() }) as Cell),
      ),
      activeBlock: {
        shape: state.block,
        type: getTetrominoTypeFromShape(state.block),
        form: state.bForm,
      },
      cCol: state.cCol,
      cRow: state.cRow,
      blockIndex: state.blockIndex,
      canHold: state.canHold,
      holdBlock: state.holdBlock,
      listBlock,
    },
  };
}

export function deepCompareState(localFrame: FrameHistory, serverState: ServerState) {
  const local = localFrame.state;

  const localBoard = local.board;
  const serverBoard = serverState.boardState.board;
  if (serverBoard.length != localBoard.length) return false;
  for (let i = 0; i < localBoard.length; i++) {
    if (serverBoard[i].length !== localBoard[i].length) return false;
    for (let j = 0; j < localBoard[i].length; j++) {
      if (serverBoard[i][j].value !== localBoard[i][j].value) return false;
    }
  }
  const localBlock = local.activeBlock?.shape;
  const serverBlock = serverState.boardState.activeBlock?.shape;
  if (!serverBlock || serverBlock.length != localBlock!.length) return false;
  for (let i = 0; i < localBlock!.length; i++) {
    if (serverBlock[i].length !== localBlock![i].length) return false;
    for (let j = 0; j < localBlock![i].length; j++) {
      if (serverBlock[i][j] !== localBlock![i][j]) return false;
    }
  }
  if (
    local.cRow != serverState.boardState.cRow ||
    local.cCol != serverState.boardState.cCol ||
    local.canHold != serverState.boardState.canHold ||
    //localFrame.dropSpeed != serverState.boardState.dropSpeed ||
    local.blockIndex != serverState.boardState.blockIndex ||
    localFrame.onGround != serverState.onGround ||
    local.holdBlock != serverState.boardState.holdBlock ||
    !equalFloat(localFrame.gravityTime, serverState.gravityTime) ||
    !equalFloat(localFrame.lockTime, serverState.lockTime)
  ) {
    return false;
  }

  return true;
}
const equalFloat = (a: number, b: number, eps = 0.1) => Math.abs(a - b) <= eps;
