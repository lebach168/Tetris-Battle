import type { Replay, ReplayTrack } from '@/game/replay/types';
import { BOARD_HEIGHT, BOARD_WIDTH, type Tetromino } from '@/game/tetris';
import data from './replays.json';

/**
 * Sample matches, played by two bots under the real rules. They stand in until the server
 * can record matches. Delete this folder once `api/replays.ts` calls the server.
 */

const KEYS: Record<string, string> = {
  l: 'left',
  r: 'right',
  u: 'rotate',
  z: 'rrotate',
  d: 'down',
  e: 'downOff',
  s: 'space',
  h: 'hold',
};

type PackedTrack = { pieces: string; inputs: string; garbage: number[][] };

/** Inputs are packed as "ticks since the last key, then the key": "20l2l" is left at 20 and 22. */
function unpackTrack({ pieces, inputs, garbage }: PackedTrack): ReplayTrack {
  let frame = 0;
  return {
    pieces: Array.from(pieces, (piece) => Number(piece) as Tetromino),
    inputs: Array.from(inputs.matchAll(/(\d+)([a-z])/g), ([, wait, key]) => {
      frame += Number(wait);
      return { frame, keys: [KEYS[key]] };
    }),
    garbage: garbage.map(([at, rows, gap]) => ({ frame: at, rows, gap })),
  };
}

const unpackBoard = (cells: string) =>
  Array.from({ length: BOARD_HEIGHT }, (_, row) =>
    Array.from(cells.slice(row * BOARD_WIDTH, (row + 1) * BOARD_WIDTH), Number),
  );

/** Every sample has the current player in it, stored under the id "me". */
export function sampleReplays(myId: string): Replay[] {
  const toId = (id: string) => (id === 'me' ? myId : id);
  return data.map((match) => {
    const [first, second] = match.players.map((player) => ({
      ...player,
      id: toId(player.id),
      finalBoard: unpackBoard(player.finalBoard),
    }));
    const [firstTrack, secondTrack] = match.tracks.map(unpackTrack);
    return {
      ...match,
      winnerId: toId(match.winnerId),
      players: [first, second],
      tracks: [firstTrack, secondTrack],
    };
  });
}
