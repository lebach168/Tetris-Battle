import {
  applyBlockOnBoard,
  countFullRows,
  createEmptyBoard,
  findLandingPosition,
  hasCollision,
} from '@/game/board';
import { Emitter } from '@/game/emitter';
import { clearInputBuffer, createInputBuffer, listenToKeyboard } from '@/game/keyboard';
import { type BoardState, MovementPrediction } from '@/game/prediction';
import type { InputBuffer, WsMessage } from '@/game/protocol';
import {
  type BoardGrid,
  type Cell,
  DropSpeed,
  keys,
  LockDelay,
  type Tetromino,
  VISIBLE_HEIGHT,
} from '@/game/tetris';

const TICK_RATE = 30;
const TICK_INTERVAL_MS = 1000 / TICK_RATE;
const NET_SEND_EVERY = 2;
const HISTORY_MAX_SIZE = 100;
const LEVEL = 0;

export type FrameHistory = {
  frame: number;
  state: BoardState;
  inputs: string[];
  gravityTime: number;
  lockTime: number;
  onGround: boolean;
  dropSpeed: number;
  timestamp: number;
  stats: BattleStats;
};

/** Counted for display only. The rules never read them. */
export type BattleStats = { lines: number; pieces: number; score: number };

/** 100 for one line, 200 a line for more at once. */
const scoreFor = (lines: number) => (lines > 1 ? lines * 200 : lines * 100);
const LINES_PER_LEVEL = 10;

export type BattlePhase = 'idle' | 'playing' | 'paused' | 'over';

const visibleRows = (board: BoardGrid): BoardGrid => board.slice(2, 2 + VISIBLE_HEIGHT);

/**
 * The player's side of a match: fixed 30 ticks/s loop, input handling, local
 * prediction, and replay when the server disagrees. It has no React in it. The UI
 * subscribes to it and reads the getters.
 */
export class BattleEngine extends Emitter {
  private readonly prediction = new MovementPrediction();
  private readonly send: (msg: WsMessage) => void;

  private phase: BattlePhase = 'idle';
  private visibleBoard: BoardGrid = visibleRows(createEmptyBoard());

  // Loop
  private animationFrameId: number | null = null;
  private startTimeout: ReturnType<typeof setTimeout> | null = null;
  private stopKeyboard: (() => void) | null = null;
  private lastFrameTime = 0;
  private accumulatedTime = 0;
  private frameCounter = 0;

  // Piece timing
  private gravityTimer = 0;
  private lockTimer = 0;
  private onGround = false;
  private stats: BattleStats = { lines: 0, pieces: 0, score: 0 };
  private dropSpeed: number = DropSpeed.DropLevel(LEVEL);

  // Inputs. Replay has its own buffer so it never touches keys pressed meanwhile.
  private readonly inputBuffer = createInputBuffer();
  private readonly replayInputBuffer = createInputBuffer();
  private pendingInputs: Array<{ keys: string[]; frame: number }> = [];

  // Reconciling with the server
  private history: FrameHistory[] = [];
  private inputDesync = false;
  private replayFromFrame = 0;
  private replayIndex: number | null = null;

  constructor(send: (msg: WsMessage) => void) {
    super();
    this.send = send;
  }

  // --- Read by the UI ---

  getPhase = () => this.phase;
  getBoard = () => this.visibleBoard;
  getHold = () => this.prediction.state.holdBlock;
  getSeconds = () => Math.floor(this.frameCounter / TICK_RATE);
  getMilliseconds = () => Math.round(this.frameCounter * TICK_INTERVAL_MS);
  getLines = () => this.stats.lines;
  getPieces = () => this.stats.pieces;
  getScore = () => this.stats.score;
  /** Display only for now: the drop speed stays the same at every level. */
  getLevel = () => 1 + Math.floor(this.stats.lines / LINES_PER_LEVEL);
  /** The n-th upcoming piece, 1 being the next one. 0 when there is none yet. */
  getNext = (n: number): Tetromino | 0 => {
    const { listBlock, blockIndex } = this.prediction.state;
    return listBlock?.[blockIndex + n] ?? 0;
  };

  // --- Commands ---

  start = () => {
    this.send({ type: 'ready', timestamp: Date.now() });
  };

  pause = () => {
    this.setPaused(true);
    this.send({ type: 'pause' });
  };

  unpause = () => {
    this.setPaused(false);
    this.send({ type: 'unpause', payload: {} });
  };

  /** Ends the game early, for modes with a goal. */
  finish = () => {
    this.setPhase('over');
  };

  dispose = () => {
    if (this.startTimeout) clearTimeout(this.startTimeout);
    this.startTimeout = null;
    this.stopLoop();
  };

  handleMessage = (msg: WsMessage) => {
    switch (msg.type) {
      case 'start':
        this.handleStart(msg);
        break;
      case 'pause':
        this.setPaused(true);
        break;
      case 'unpause':
        this.setPaused(false);
        break;
      case 'input-server':
        this.checkInputsSync(msg);
        break;
      case 'garbage-sync':
        this.checkGarbageSync(msg);
        break;
    }
  };

  // --- Phase ---

  private setPhase(phase: BattlePhase) {
    if (this.phase === phase) return;
    this.phase = phase;
    if (phase === 'playing') this.startLoop();
    else this.stopLoop();
    this.emit();
  }

  private setPaused(paused: boolean) {
    if (paused && this.phase === 'playing') this.setPhase('paused');
    if (!paused && this.phase === 'paused') this.setPhase('playing');
  }

  private startLoop() {
    this.lastFrameTime = performance.now();
    this.gravityTimer = 0;
    this.stopKeyboard = listenToKeyboard(this.inputBuffer);
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private stopLoop() {
    if (this.animationFrameId !== null) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
    this.stopKeyboard?.();
    this.stopKeyboard = null;
  }

  private handleStart(msg: WsMessage) {
    if (msg.error !== undefined) return;
    if (this.phase === 'playing' || this.phase === 'paused') return;

    const startAt = msg.payload?.startAt;
    const listBlock = (msg.payload?.listBlock ?? []) as Tetromino[];
    const delay = startAt ? Math.max(0, startAt - Date.now()) : 0;

    this.startTimeout = setTimeout(() => {
      this.prediction.applyAction({ type: 'start', payload: { listBlock } });
      this.updateVisibleBoard();
      this.setPhase('playing');
    }, delay);

    this.send({ type: 'start', payload: {}, timestamp: Date.now() });
  }

  // --- Loop ---

  private loop = (timestamp: number) => {
    const delta = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;
    this.accumulatedTime += delta;

    if (this.inputDesync) this.rewindForReplay(timestamp);
    // While replaying, ticks re-run history and nothing is sent to the server.
    let syncing = this.inputDesync;

    let ticked = false;
    while (this.accumulatedTime >= TICK_INTERVAL_MS) {
      this.accumulatedTime -= TICK_INTERVAL_MS;
      ticked = true;
      if (syncing && this.replayIndex !== null) syncing = this.replayTick(this.replayIndex);
      else this.liveTick(timestamp, syncing);
    }

    if (ticked) {
      this.updateVisibleBoard();
      this.emit();
    }
    // The phase can change inside a tick, when the player tops out.
    if (this.phase === 'playing') this.animationFrameId = requestAnimationFrame(this.loop);
  };

  /** Goes back to the first frame the server disagreed with, if it is still in history. */
  private rewindForReplay(timestamp: number) {
    const idx = this.history.findIndex((h) => h.frame === this.replayFromFrame);
    if (idx < 0) return;

    const entry = this.history[idx];
    // Anchor on the end of the previous frame, or one tick earlier when there is none.
    const anchor = idx > 0 ? this.history[idx - 1].timestamp : entry.timestamp - TICK_INTERVAL_MS;
    this.accumulatedTime = Math.max(0, timestamp - anchor);

    this.restoreBoardState(entry.state);
    this.gravityTimer = entry.gravityTime;
    this.lockTimer = entry.lockTime;
    this.onGround = entry.onGround;
    this.dropSpeed = entry.dropSpeed;
    this.stats = entry.stats;
    this.replayIndex = idx;
  }

  private restoreBoardState(snapshot: BoardState) {
    const state = this.prediction.state;
    const copy = structuredClone(snapshot);
    state.board = copy.board;
    state.activeBlock = copy.activeBlock;
    state.cCol = copy.cCol;
    state.cRow = copy.cRow;
    state.blockIndex = copy.blockIndex;
    state.canHold = copy.canHold;
    state.holdBlock = copy.holdBlock;
  }

  private liveTick(timestamp: number, syncing: boolean) {
    const frame = ++this.frameCounter;
    const inputs = keys.filter((key) => this.inputBuffer[key]) as string[];
    this.pendingInputs.push({ keys: inputs, frame });

    if (!syncing && frame % NET_SEND_EVERY === 0) {
      this.send({ type: 'inputs', payload: { inputs: this.pendingInputs, latestFrame: frame } });
      this.pendingInputs = [];
    }

    this.applyInputs(this.inputBuffer);
    const dropSpeed = this.dropSpeed;
    this.advancePiece();

    this.trimHistory();
    this.history.push({
      ...this.snapshot(dropSpeed),
      frame,
      inputs,
      // Real start time of the frame, without the time left over for the next one.
      timestamp: timestamp - this.accumulatedTime,
    });
  }

  /** Re-runs one frame of history. Returns false once it has caught up. */
  private replayTick(index: number): boolean {
    const buffer = this.replayInputBuffer;
    clearInputBuffer(buffer);
    for (const key of this.history[index].inputs) {
      switch (key) {
        case 'rotate_right':
          buffer.rotate = true;
          break;
        case 'rotate_left':
          buffer.rrotate = true;
          break;
        case 'left':
        case 'right':
        case 'down':
        case 'downOff':
        case 'space':
        case 'hold':
          buffer[key] = true;
          break;
      }
    }

    this.applyInputs(buffer);
    const dropSpeed = this.dropSpeed;
    this.advancePiece();

    this.trimHistory();
    // The entry is gone when trimming shifted the newest frame out from under the index.
    const entry = this.history[index];
    if (entry) this.history[index] = { ...entry, ...this.snapshot(dropSpeed) };
    this.replayIndex = index + 1;

    if (this.replayIndex < this.history.length) return true;

    const last = this.history[this.history.length - 1];
    if (last) this.frameCounter = last.frame + 1;
    this.inputDesync = false;
    this.replayFromFrame = 0;
    this.replayIndex = null;
    return false;
  }

  private trimHistory() {
    if (this.history.length > HISTORY_MAX_SIZE) this.history.shift();
  }

  private snapshot(dropSpeed: number) {
    return {
      state: structuredClone(this.prediction.state),
      gravityTime: this.gravityTimer,
      lockTime: this.lockTimer,
      onGround: this.onGround,
      dropSpeed,
      stats: this.stats,
    };
  }

  // --- One tick ---

  /** Order matters: move, rotate, soft drop, hold, hard drop. */
  private applyInputs(buffer: InputBuffer) {
    const press = (key: string) =>
      this.prediction.applyAction({ type: 'key_event', payload: { key } });

    if (buffer.left) press('left');
    if (buffer.right) press('right');
    if (buffer.rotate) press('rotate_right');
    if (buffer.rrotate) press('rotate_left');
    if (buffer.down) this.dropSpeed = DropSpeed.SoftDrop;
    if (buffer.downOff) this.dropSpeed = DropSpeed.DropLevel(LEVEL);
    if (buffer.hold) press('hold');
    if (buffer.space) {
      press('space');
      this.onGround = true;
      this.lockTimer = LockDelay;
    }
    clearInputBuffer(buffer);
  }

  private advancePiece() {
    const state = this.prediction.state;
    const landingRow = findLandingPosition(state.board, state.activeBlock!, state.cRow, state.cCol);

    if (this.onGround) {
      this.lockTimer += TICK_INTERVAL_MS;
    } else {
      this.gravityTimer += TICK_INTERVAL_MS;
      if (this.gravityTimer >= this.dropSpeed) {
        if (state.cRow < landingRow) {
          this.prediction.applyAction({ type: 'drop' });
          this.gravityTimer -= this.dropSpeed;
        }
        if (state.cRow >= landingRow) this.onGround = true;
      }
    }
    this.commitPiece();
  }

  /** Locks the piece once it has rested long enough, then spawns the next one. */
  private commitPiece() {
    if (!this.onGround) return;

    const state = this.prediction.state;
    const landingRow = findLandingPosition(state.board, state.activeBlock!, state.cRow, state.cCol);
    if (state.cRow < landingRow) {
      this.onGround = false;
      this.lockTimer = 0;
      return;
    }
    if (this.lockTimer < LockDelay) return;

    const committedBoard = structuredClone(state.board);
    applyBlockOnBoard(committedBoard, landingRow, state.cCol, state.activeBlock!);
    const cleared = countFullRows(committedBoard);
    this.stats = {
      lines: this.stats.lines + cleared,
      pieces: this.stats.pieces + 1,
      score: this.stats.score + scoreFor(cleared),
    };
    this.prediction.applyAction({ type: 'commit', payload: { committedBoard } });
    this.checkGameOver();
    this.onGround = false;
    this.lockTimer = 0;
    this.gravityTimer = 0;
  }

  private checkGameOver() {
    const { board, activeBlock } = this.prediction.state;
    if (activeBlock && hasCollision(board, activeBlock, 0, 4)) this.setPhase('over');
  }

  private updateVisibleBoard() {
    const { board, activeBlock, cRow, cCol } = this.prediction.state;
    const copy = board.map((row) => row.slice());
    if (activeBlock) applyBlockOnBoard(copy, cRow, cCol, activeBlock);
    this.visibleBoard = visibleRows(copy);
  }

  // --- Server messages ---

  /** Compares the inputs the server confirmed with ours and schedules a replay on a mismatch. */
  private checkInputsSync(msg: WsMessage) {
    const records = msg.payload?.inputs;
    if (!Array.isArray(records)) return;

    for (const { frame, keys: serverKeys } of records) {
      if (!Array.isArray(serverKeys)) continue;
      const entry = this.history.find((h) => h.frame === frame);
      if (!entry) continue;

      const equal =
        entry.inputs.length === serverKeys.length &&
        entry.inputs.every((key) => serverKeys.includes(key));
      if (equal) continue;

      entry.inputs = serverKeys.slice();
      // Later mismatches are covered by the replay from the earliest one.
      if (!this.inputDesync) {
        this.inputDesync = true;
        this.replayFromFrame = frame;
      }
      console.debug('[battle] input mismatch at frame', frame);
    }
  }

  /** Puts the server's garbage rows into history, then replays from the next frame. */
  private checkGarbageSync(msg: WsMessage) {
    const payload = msg.payload;
    if (!payload?.state?.board) return;

    const frame = payload.latestFrame ?? 0;
    const entry = this.history.find((h) => h.frame === frame);
    if (!entry) {
      console.warn(`[battle] garbage sync: frame ${frame} not found in history`);
      return;
    }

    const { canHold, holdBlock, blockIndex, listBlock } = entry.state;
    entry.state = {
      board: payload.state.board.map((row) => row.map((value): Cell => ({ value }))),
      cCol: payload.state.cCol ?? entry.state.cCol,
      cRow: payload.state.cRow ?? entry.state.cRow,
      canHold,
      holdBlock,
      blockIndex,
      listBlock,
    };

    this.inputDesync = true;
    this.replayFromFrame = frame + 1;
    this.replayIndex = null; // set by the loop once it finds the frame
  }
}
