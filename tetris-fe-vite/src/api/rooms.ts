import { API_URL, WS_URL } from '@/config';

/** A room as the server lists it. Players are ids; see `displayName`. */
export type Room = { id: string; players: string[] };

type RoomDto = { ID: string; players?: Array<{ ID: string }> };

export const SEATS_PER_ROOM = 2;

const toRoom = (dto: RoomDto): Room => ({
  id: dto.ID,
  players: (dto.players ?? []).map((player) => player.ID).sort(),
});

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}

export async function listRooms(): Promise<Room[]> {
  const { rooms } = await request<{ rooms: RoomDto[] }>('/rooms');
  return rooms.map(toRoom).sort((a, b) => a.id.localeCompare(b.id));
}

export async function createRoom(playerId: string): Promise<Room> {
  const { room } = await request<{ room: RoomDto }>('/rooms', {
    method: 'POST',
    body: JSON.stringify({ playerID: playerId, key: '' }),
  });
  return toRoom(room);
}

export const isFullFor = (room: Room | undefined, playerId: string) =>
  !!room && room.players.length >= SEATS_PER_ROOM && !room.players.includes(playerId);

export const matchUrl = (roomId: string, playerId: string) =>
  `${WS_URL}/ws/match?roomid=${encodeURIComponent(roomId)}&playerid=${encodeURIComponent(playerId)}`;
