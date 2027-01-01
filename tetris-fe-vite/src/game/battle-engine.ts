import {
  applyBlockOnBoard,
  countFullRows,
  createEmptyBoard,
  findLandingPosition,
  getTetrominoTypeFromShape,
  hasCollision,
} from '@/game/board';
import { Emitter } from '@/game/emitter';
import { clearInputBuffer, createInputBuffer, listenToKeyboard } from '@/game/keyboard';
import { MovementPrediction } from '@/game/prediction';
import type { InputBuffer, Snapshot, WsMessage } from '@/game/protocol';
import {
  type BoardGrid,
  DropSpeed,
  keys,
  LockDelay,
  type Tetromino,
  VISIBLE_HEIGHT,
} from '@/game/tetris';

const TICK_RATE = 30;
const TICK_INTERVAL_MS = 1000 / TICK_RATE;
const NET_SEND_EVERY = 2;
/** Frames of our own keys kept to put back on top of a snapshot. */
const KEYS_KEPT = 150;
/**
 * After a longer gap, ask the server instead of playing to catch up. Snapshots come every
 * second, so a hidden tab that still gets them never reaches this.
 */
const MAX_GAP_MS = 1500;
/** With no answer after this long, the connection is taken for dead. */
const SYNC_TIMEOUT_MS = 3000;
/** How far the frame counter may be from where the server needs it. */
const MAX_BEHIND = 3;
const MAX_AHEAD = 20;
const LEVEL = 0;

type FrameKeys = { keys: string[]; frame: number };

/** Counted for display only. The rules never read them. */
export type BattleStats = { lines: number; pieces: number; score: number };

/** 100 for one line, 200 a line for more at once. */
const scoreFor = (lines: number) => (lines > 1 ? lines * 200 : lines * 100);
const LINES_PER_LEVEL = 10;

export type BattlePhase = 'idle' | 'playing' | 'paused' | 'over';

const visibleRows = (board: BoardGrid): BoardGrid => board.slice(2, 2 + VISIBLE_HEIGHT);

/**
 * The player's side of a match: fixed 30 ticks/s loop, input handling and local
 * prediction. It has no React in it. The UI subscribes to it and reads the getters.
 *
 * In an online match the server has the last word. It sends snapshots, and the engine
 * puts the keys pressed since then back on top. That also brings a player back after
 * the browser froze the tab. Without `online` nobody else is there to decide.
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

  private readonly inputBuffer = createInputBuffer();
  private pendingInputs: FrameKeys[] = [];

  // Keeping up with the server
  private readonly online: { onStalled: () => void } | null;
  private recentKeys: FrameKeys[] = [];
  /** When we asked for a snapshot. Null while in sync, Infinity while there is no connection. */
  private syncingSince: number | null = null;
  /** Topped out here. The server still has to confirm it. */
  private isToppedOut = false;
  private winner: string | null = null;

  constructor(send: (msg: WsMessage) => void, online?: { onStalled: () => void }) {
    super();
    this.send = send;
    this.online = online ?? null;
  }

  // --- Read by the UI ---

  getPhase = () => this.phase;
  isSyncing = () => this.syncingSince !== null;
  /** Player id of the winner, once the server has called the match. */
  getWinner = () => this.winner;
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

  /** Stops playing until the server says where the match is now. */
  resync = () => {
    this.hold(Date.now());
    this.send({ type: 'resync', timestamp: Date.now() });
  };

  /** Stops playing because the connection is gone. */
  disconnect = () => this.hold(Infinity);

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
      case 'snapshot':
        this.applySnapshot(msg);
        break;
      case 'gameover':
        this.winner = msg.playerid ?? null;
        this.syncingSince = null;
        this.setPhase('over');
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

    this.syncingSince = null;
    this.startTimeout = setTimeout(() => {
      this.prediction.applyAction({ type: 'start', payload: { listBlock } });
      this.updateVisibleBoard();
      this.setPhase('playing');
    }, delay);
  }

  // --- Loop ---

  private loop = (timestamp: number) => {
    // A snapshot can set lastFrameTime a little after this frame's timestamp.
    const delta = Math.max(0, timestamp - this.lastFrameTime);
    this.lastFrameTime = Math.max(this.lastFrameTime, timestamp);

    if (this.online && this.syncingSince === null && delta > MAX_GAP_MS) this.resync();
    if (this.syncingSince === null) this.playFor(delta);
    else if (Date.now() - this.syncingSince > SYNC_TIMEOUT_MS) {
      this.disconnect();
      this.online?.onStalled();
    }
    // The phase can change inside a tick, when the player tops out.
    if (this.phase === 'playing') this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private playFor(ms: number) {
    this.accumulatedTime += ms;
    if (this.accumulatedTime < TICK_INTERVAL_MS) return;
    while (this.accumulatedTime >= TICK_INTERVAL_MS) {
      this.accumulatedTime -= TICK_INTERVAL_MS;
      this.liveTick();
    }
    this.updateVisibleBoard();
    this.emit();
  }

  private liveTick() {
    const frame = ++this.frameCounter;
    const pressed = keys.filter((key) => this.inputBuffer[key]) as string[];
    clearInputBuffer(this.inputBuffer);

    if (this.online) {
      const entry = { keys: pressed, frame };
      this.recentKeys.push(entry);
      if (this.recentKeys.length > KEYS_KEPT) this.recentKeys.shift();
      this.pendingInputs.push(entry);
      if (frame % NET_SEND_EVERY === 0) {
        this.send({
          type: 'inputs',
          payload: { inputs: this.pendingInputs, latestFrame: frame },
          timestamp: Date.now(),
        });
        this.pendingInputs = [];
      }
    }
    this.playFrame(pressed);
  }

  private playFrame(pressed: string[]) {
    if (this.isToppedOut) return;
    this.applyInputs(pressed);
    this.advancePiece();
  }

  // --- One tick ---

  /** Order matters: move, rotate, soft drop, hold, hard drop. */
  private applyInputs(pressed: string[]) {
    const has = (key: keyof InputBuffer) => pressed.includes(key);
    const press = (key: string) =>
      this.prediction.applyAction({ type: 'key_event', payload: { key } });

    if (has('left')) press('left');
    if (has('right')) press('right');
    if (has('rotate')) press('rotate_right');
    else if (has('rrotate')) press('rotate_left');
    if (has('down')) this.dropSpeed = DropSpeed.SoftDrop;
    if (has('downOff')) this.dropSpeed = DropSpeed.DropLevel(LEVEL);
    if (has('hold')) press('hold');
    if (has('space')) {
      press('space');
      this.onGround = true;
      this.lockTimer = LockDelay;
    }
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
    if (!activeBlock || !hasCollision(board, activeBlock, 0, 4)) return;
    if (this.online) this.isToppedOut = true;
    else this.setPhase('over');
  }

  private updateVisibleBoard() {
    const { board, activeBlock, cRow, cCol } = this.prediction.state;
    const copy = board.map((row) => row.slice());
    if (activeBlock) applyBlockOnBoard(copy, cRow, cCol, activeBlock);
    this.visibleBoard = visibleRows(copy);
  }

  // --- Keeping up with the server ---

  private hold(since: number) {
    this.syncingSince = since;
    this.recentKeys = [];
    this.pendingInputs = [];
    clearInputBuffer(this.inputBuffer);
    this.emit();
  }

  private applySnapshot(msg: WsMessage) {
    const snapshot = msg.payload?.snapshot;
    const listBlock = msg.payload?.listBlock as Tetromino[] | undefined;
    if (!snapshot || this.phase === 'over') return;
    // A reloaded page knows nothing yet, so it also needs the piece list.
    if (this.phase === 'idle' && !listBlock) return;

    // The server sends back our own clock, moved on by the time it held on to it.
    // It is 0 until the server has heard from us.
    const sentAt = msg.timestamp || Date.now();
    const roundTrip = Math.max(0, Date.now() - sentAt);
    const wasSyncing = this.syncingSince !== null;
    if (this.syncingSince !== null) {
      if (sentAt < this.syncingSince) return; // older than our question
    } else if (roundTrip > MAX_GAP_MS && this.phase === 'playing') {
      this.resync(); // it waited in the queue of a frozen tab
      return;
    }

    if (listBlock) this.prediction.state.listBlock = listBlock;
    this.restore(snapshot);

    // Our frames have to reach the server about when its own clock gets there.
    const target = snapshot.tick + Math.ceil(roundTrip / TICK_INTERVAL_MS);
    const isOff =
      wasSyncing ||
      this.frameCounter < Math.max(snapshot.frame, target - MAX_BEHIND) ||
      this.frameCounter > target + MAX_AHEAD;
    if (isOff) {
      const isUseful = ({ frame }: FrameKeys) =>
        frame > snapshot.frame && frame <= this.frameCounter;
      this.frameCounter = Math.max(snapshot.frame, target);
      this.accumulatedTime = 0;
      this.lastFrameTime = performance.now();
      this.pendingInputs = this.pendingInputs.filter(isUseful);
      this.recentKeys = this.recentKeys.filter(isUseful);
    }

    const keysAt = new Map(this.recentKeys.map((entry) => [entry.frame, entry.keys]));
    for (let frame = snapshot.frame + 1; frame <= this.frameCounter; frame++) {
      this.playFrame(keysAt.get(frame) ?? []);
    }

    this.syncingSince = null;
    this.updateVisibleBoard();
    if (this.phase === 'idle') this.setPhase('playing');
    // Otherwise it may have left the server before our own pause got there.
    if (wasSyncing) this.setPaused(snapshot.paused);
    this.emit();
  }

  private restore(snapshot: Snapshot) {
    const state = this.prediction.state;
    state.board = snapshot.board.map((row) => row.map((value) => ({ value })));
    state.activeBlock = {
      type: getTetrominoTypeFromShape(snapshot.block),
      shape: snapshot.block,
      form: snapshot.form,
    };
    state.cRow = snapshot.cRow;
    state.cCol = snapshot.cCol;
    state.blockIndex = snapshot.blockIndex;
    state.holdBlock = snapshot.holdBlock;
    state.canHold = snapshot.canHold;
    this.gravityTimer = snapshot.gravityTime;
    this.lockTimer = snapshot.lockTime;
    this.onGround = snapshot.onGround;
    this.dropSpeed = snapshot.dropSpeed;
    this.stats = { lines: snapshot.lines, pieces: snapshot.pieces, score: snapshot.score };
    this.isToppedOut = false;
  }
}
