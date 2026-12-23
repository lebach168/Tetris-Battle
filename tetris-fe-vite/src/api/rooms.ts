import { WS_URL } from '@/config';

export type Player = { id: string; name: string };
export type Room = { id: string; name: string; players: Player[] };

export const SEATS_PER_ROOM = 2;

// The backend only knows this one test room for now.
const TEST_ROOM = 'ABC12';

export const matchUrl = (playerId: string) =>
  `${WS_URL}/ws/match?roomid=${TEST_ROOM}&playerid=${encodeURIComponent(playerId)}`;

// --- Placeholder data until the lobby talks to GET/POST /rooms ---

export const MOCK_ROOMS: Room[] = [
  { id: '1', name: 'ABC12', players: [{ id: 'u1', name: 'Alice' }] },
  {
    id: '2',
    name: 'DEF34',
    players: [
      { id: 'u2', name: 'Bob' },
      { id: 'u3', name: 'Cindy' },
    ],
  },
  { id: '3', name: 'XXXXX', players: [] },
];

const fakeDelay = () => new Promise((resolve) => setTimeout(resolve, 500));

/** Creates a room and returns the id to play as. */
export async function createRoom(): Promise<string> {
  await fakeDelay();
  return 'anon123';
}

/** Takes a seat in a room and returns the id to play as. */
export async function joinRoom(_roomId: string): Promise<string> {
  await fakeDelay();
  return 'anon456';
}
