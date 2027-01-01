export interface InputBuffer {
  left: boolean;
  right: boolean;
  rotate: boolean; //rotate clockwise with arrow up
  rrotate: boolean; //rotate Counter Clockwise
  down: boolean;
  space: boolean;
  hold: boolean;
  downOff: boolean;
}

/** A player's side as the server has it, up to and including `frame`. */
export type Snapshot = {
  frame: number;
  tick: number; // the server's clock, a little ahead of `frame` when our keys are late
  paused: boolean;
  board: number[][];
  block: number[][];
  form: number;
  cRow: number;
  cCol: number;
  blockIndex: number;
  holdBlock: number;
  canHold: boolean;
  onGround: boolean;
  dropSpeed: number;
  gravityTime: number;
  lockTime: number;
  lines: number;
  pieces: number;
  score: number;
};

/** What the server says about the other player. */
export type PlayerStatus = 'here' | 'away' | 'disconnected';

export type WsMessage = {
  type: string;
  playerid?: string; // the winner, in 'gameover'
  payload?: {
    startAt?: number; //millisecond from UNIX Epoch aka timestamp
    latestFrame?: number;
    listBlock?: number[];
    inputs?: Array<{ keys: string[]; frame: number }>; // batched input events
    status?: PlayerStatus;
    snapshot?: Snapshot;
    state?: {
      board?: number[][];
      block?: number[][]; // active block shape
      cRow?: number;
      cCol?: number;
    };
  };
  timestamp?: number;
  error?: string;
};

export type MessageHandler = (msg: WsMessage) => void;
