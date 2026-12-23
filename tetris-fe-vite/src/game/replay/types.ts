import type { Tetromino } from '@/game/tetris';

/** One player's line in the replay list. */
export type ReplayPlayer = {
  id: string;
  lines: number;
  /** Garbage rows sent to the other player. */
  sent: number;
  /** The board when the match ended: 22 rows of 10 cells, as the server sends boards. */
  finalBoard: number[][];
};

/** What the replay list needs. */
export type ReplaySummary = {
  id: string;
  /** ISO date and time. */
  playedAt: string;
  /** Length of the match in ticks, 30 to a second. */
  frames: number;
  winnerId: string;
  players: [ReplayPlayer, ReplayPlayer];
};

/** Everything one player's game is rebuilt from. Frames count from 1. */
export type ReplayTrack = {
  pieces: Tetromino[];
  /** Same shape as the inputs in a match. Frames without a key are left out. */
  inputs: Array<{ frame: number; keys: string[] }>;
  /** Garbage rows as they land on this player's board. `gap` is the open column. */
  garbage: Array<{ frame: number; rows: number; gap: number }>;
};

export type Replay = ReplaySummary & { tracks: [ReplayTrack, ReplayTrack] };
