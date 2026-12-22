import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import {
  createRoom,
  joinRoom,
  MOCK_ROOMS,
  type Player,
  type Room,
  SEATS_PER_ROOM,
} from '@/api/rooms';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import PixelAvatar from '@/components/ui/PixelAvatar';
import TextField from '@/components/ui/TextField';

const PAGE_SIZE = 10;

function Seat({ player, color }: { player?: Player; color: string }) {
  if (!player) return <span className="min-w-28 flex-1 text-ink-soft">Open seat</span>;
  return (
    <span className="flex min-w-28 flex-1 items-center gap-2.5">
      <PixelAvatar id={player.id} className={color} />
      <span className="truncate" title={player.name}>
        {player.name}
      </span>
    </span>
  );
}

function RoomRow({
  room,
  disabled,
  onJoin,
}: {
  room: Room;
  disabled: boolean;
  onJoin: () => void;
}) {
  const isFull = room.players.length >= SEATS_PER_ROOM;
  return (
    <li className="flex min-h-[68px] flex-wrap items-center gap-x-6 gap-y-2 border-b-2 border-ground py-3 last:border-b-0">
      <span className="w-full font-pixel text-[22px] sm:w-28">{room.name}</span>
      <Seat player={room.players[0]} color="text-you" />
      <Seat player={room.players[1]} color="text-opp" />
      {isFull ? (
        <span className="w-24 text-ink-soft sm:text-center">Full</span>
      ) : (
        <Button
          className="w-24"
          disabled={disabled}
          onClick={onJoin}
          aria-label={`Join room ${room.name}`}
        >
          Join
        </Button>
      )}
    </li>
  );
}

export default function RoomList() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [isEntering, setIsEntering] = useState(false);

  const search = query.trim().toLowerCase();
  const rooms = MOCK_ROOMS.filter((room) => room.name.toLowerCase().includes(search));
  const pageCount = Math.ceil(rooms.length / PAGE_SIZE);
  const visible = rooms.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const enter = async (getPlayerId: () => Promise<string>) => {
    setIsEntering(true);
    try {
      const id = await getPlayerId();
      await navigate({ to: '/match/$id', params: { id } });
    } finally {
      setIsEntering(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-pixel text-5xl">Pick a room</h1>
          <p className="mt-2 text-ink-soft">
            Two players per room. Clear lines to send garbage to the other side.
          </p>
        </div>
        <Button disabled={isEntering} onClick={() => enter(createRoom)}>
          Create room
        </Button>
      </div>

      <div className="mt-8 mb-3.5 flex gap-3">
        <TextField
          label="Search room name"
          hideLabel
          type="search"
          placeholder="Search room name"
          className="max-w-80 flex-1"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }}
        />
        <Button tone="surface" onClick={() => window.location.reload()}>
          Refresh
        </Button>
      </div>

      <Panel>
        {visible.length > 0 ? (
          <ul className="px-2">
            {visible.map((room) => (
              <RoomRow
                key={room.id}
                room={room}
                disabled={isEntering}
                onJoin={() => enter(() => joinRoom(room.id))}
              />
            ))}
          </ul>
        ) : (
          <p className="px-2 py-8 text-center text-ink-soft">No room has that name.</p>
        )}
      </Panel>

      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <Button tone="surface" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Back
          </Button>
          <span>
            Page {page + 1} of {pageCount}
          </span>
          <Button tone="surface" disabled={page >= pageCount - 1} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
