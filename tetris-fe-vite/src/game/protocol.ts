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

export type WsMessage = {
  type: string;
  playerid?: string; //might use in future
  payload?: {
    startAt?: number; //millisecond from UNIX Epoch aka timestamp
    latestFrame?: number;
    listBlock?: number[];
    inputs?: Array<{ keys: string[]; frame: number }>; // batched input events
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
