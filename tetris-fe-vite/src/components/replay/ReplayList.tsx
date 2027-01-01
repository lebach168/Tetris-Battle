import { Link } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import GameCanvas from '@/components/match/GameCanvas';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import Panel from '@/components/ui/Panel';
import TextField from '@/components/ui/TextField';
import { displayName } from '@/game/player';
import { drawBoard, OPPONENT_PALETTE, type Palette, PLAYER_PALETTE } from '@/game/renderer';
import { TICKS_PER_SECOND } from '@/game/replay/simulator';
import type { ReplaySummary } from '@/game/replay/types';
import { VISIBLE_HEIGHT } from '@/game/tetris';
import { useSettings } from '@/hooks/useSettings';
import { formatClock, formatDate } from '@/utils/format';

const RESULTS = ['All', 'Won', 'Lost'] as const;
type Result = (typeof RESULTS)[number];

// A finished board never changes.
const noUpdates = () => () => {};

function FinalBoard({ cells, palette }: { cells: number[][]; palette: Palette }) {
  const { look } = useSettings();
  const frame = look === 'gameboy' ? 'border-[#191919]' : 'border-ink-soft';
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const board = cells.map((row) => row.map((value) => ({ value })));
      drawBoard(ctx, board.slice(2, 2 + VISIBLE_HEIGHT), palette);
    },
    [cells, palette],
  );
  return (
    <div className={`border-[3px] border-t-0 bg-black ${frame}`}>
      <GameCanvas
        draw={draw}
        subscribe={noUpdates}
        label="Final board"
        className="h-[100px] w-[50px]"
      />
    </div>
  );
}

function ReplayRow({ replay, myId }: { replay: ReplaySummary; myId: string }) {
  const [first, second] = replay.players;
  const [me, opponent] = second.id === myId ? [second, first] : [first, second];
  const name = displayName(opponent.id);
  return (
    <li className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b-2 border-ground py-4 last:border-b-0">
      <div aria-hidden="true" className="flex gap-1.5">
        <FinalBoard cells={me.finalBoard} palette={PLAYER_PALETTE} />
        <FinalBoard cells={opponent.finalBoard} palette={OPPONENT_PALETTE} />
      </div>
      <div className="min-w-36 flex-1">
        <h2 className="font-pixel text-[26px] leading-8">
          {replay.winnerId === me.id ? 'Won' : 'Lost'}
        </h2>
        <p className="truncate" title={name}>
          against {name}
        </p>
        <p className="text-ink-soft">
          <time dateTime={replay.playedAt}>{formatDate(replay.playedAt)}</time>
        </p>
      </div>
      <dl className="flex gap-7">
        {[
          ['Time', formatClock(replay.frames / TICKS_PER_SECOND)],
          ['Lines', me.lines],
          ['Sent', me.sent],
        ].map(([label, value]) => (
          <div key={label} className="min-w-11">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="text-xl leading-7 font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Link
        to="/replays/$id"
        params={{ id: replay.id }}
        className={`w-full sm:w-28 ${buttonClass()}`}
        aria-label={`Watch the match against ${name}, ${formatDate(replay.playedAt)}`}
      >
        Watch
      </Link>
    </li>
  );
}

export default function ReplayList({ replays, myId }: { replays: ReplaySummary[]; myId: string }) {
  const [result, setResult] = useState<Result>('All');
  const [query, setQuery] = useState('');

  const search = query.trim().toLowerCase();
  const visible = replays.filter(({ winnerId, players }) => {
    if (result !== 'All' && (winnerId === myId) !== (result === 'Won')) return false;
    return players.some(({ id }) => id !== myId && displayName(id).toLowerCase().includes(search));
  });

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-pixel text-5xl">Replays</h1>
      {/* Goes away together with the sample matches. */}
      <p className="mt-2 text-ink-soft">
        These are sample matches. Yours will show up here once the server records them.
      </p>

      {replays.length === 0 ? (
        <Panel className="mt-8">
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <p>No matches yet. Play one and it will be kept here.</p>
            <Link to="/room" className={buttonClass()}>
              Play online
            </Link>
          </div>
        </Panel>
      ) : (
        <>
          <div className="mt-8 mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <TextField
              label="Search by player"
              hideLabel
              type="search"
              placeholder="Search by player"
              className="w-full sm:max-w-80"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div role="group" aria-label="Result" className="flex gap-1.5">
              {RESULTS.map((option) => (
                <Button
                  key={option}
                  tone={option === result ? 'primary' : 'surface'}
                  aria-pressed={option === result}
                  onClick={() => setResult(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          </div>
          <Panel>
            {visible.length > 0 ? (
              <ul className="px-2">
                {visible.map((replay) => (
                  <ReplayRow key={replay.id} replay={replay} myId={myId} />
                ))}
              </ul>
            ) : (
              <p className="px-2 py-8 text-center text-ink-soft">No matches fit that search.</p>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
