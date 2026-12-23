import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { createRoom, isFullFor, type Room } from '@/api/rooms';
import OfflineNotice from '@/components/OfflineNotice';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import Panel from '@/components/ui/Panel';
import PixelAvatar from '@/components/ui/PixelAvatar';
import TextField from '@/components/ui/TextField';
import { displayName, getPlayerId } from '@/game/player';
import { useRooms } from '@/hooks/useRooms';

const PAGE_SIZE = 10;

function Seat({ playerId, color }: { playerId?: string; color: string }) {
  if (!playerId) return <span className="min-w-28 flex-1 text-ink-soft">Open seat</span>;
  const name = displayName(playerId);
  return (
    <span className="flex min-w-28 flex-1 items-center gap-2.5">
      <PixelAvatar id={playerId} className={color} />
      <span className="truncate" title={name}>
        {name}
      </span>
    </span>
  );
}

function RoomRow({ room }: { room: Room }) {
  return (
    <li className="flex min-h-[68px] flex-wrap items-center gap-x-6 gap-y-2 border-b-2 border-ground py-3 last:border-b-0">
      <span className="w-full font-pixel text-[22px] sm:w-28">{room.id}</span>
      <Seat playerId={room.players[0]} color="text-you" />
      <Seat playerId={room.players[1]} color="text-opp" />
      {isFullFor(room, getPlayerId()) ? (
        <span className="w-24 text-ink-soft sm:text-center">Full</span>
      ) : (
        <Link
          to="/match/$id"
          params={{ id: room.id }}
          className={`w-24 ${buttonClass()}`}
          aria-label={`Join room ${room.id}`}
        >
          Join
        </Link>
      )}
    </li>
  );
}

export default function RoomList() {
  const navigate = useNavigate();
  const { rooms, isOffline, refresh } = useRooms();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [isCreating, setIsCreating] = useState(false);

  if (isOffline) return <OfflineNotice onRetry={refresh} />;

  const search = query.trim().toLowerCase();
  const found = (rooms ?? []).filter((room) =>
    [room.id, ...room.players.map(displayName)].some((text) => text.toLowerCase().includes(search)),
  );
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  // Rooms come and go, so the page we were on may be gone.
  const current = Math.min(page, pageCount - 1);
  const visible = found.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  const create = async () => {
    setIsCreating(true);
    try {
      const room = await createRoom(getPlayerId());
      await navigate({ to: '/match/$id', params: { id: room.id } });
    } catch {
      await refresh();
    } finally {
      setIsCreating(false);
    }
  };

  let emptyText = 'No open rooms yet. Create one and send the link to a friend.';
  if (rooms === null) emptyText = 'Loading rooms.';
  else if (rooms.length > 0) emptyText = 'No room or player has that name.';

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-pixel text-5xl">Pick a room</h1>
          <p className="mt-2 text-ink-soft">
            Two players per room. Clear lines to send garbage to the other side.
          </p>
        </div>
        <Button disabled={isCreating} onClick={create}>
          Create room
        </Button>
      </div>

      <TextField
        label="Search rooms or players"
        hideLabel
        type="search"
        placeholder="Search rooms or players"
        className="mt-8 mb-3.5 max-w-80"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(0);
        }}
      />

      <Panel>
        {visible.length > 0 ? (
          <ul className="px-2">
            {visible.map((room) => (
              <RoomRow key={room.id} room={room} />
            ))}
          </ul>
        ) : (
          <p className="px-2 py-8 text-center text-ink-soft">{emptyText}</p>
        )}
      </Panel>

      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <Button tone="surface" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Back
          </Button>
          <span>
            Page {current + 1} of {pageCount}
          </span>
          <Button
            tone="surface"
            disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
