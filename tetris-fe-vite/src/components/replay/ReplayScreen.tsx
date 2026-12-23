import { Link } from '@tanstack/react-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Panel from '@/components/ui/Panel';
import { displayName } from '@/game/player';
import { ReplayPlayer } from '@/game/replay/replay-player';
import type { Replay } from '@/game/replay/types';
import { formatDate } from '@/utils/format';
import PlaybackBar from './PlaybackBar';
import ReplaySide from './ReplaySide';

const SKIP_SECONDS = 5;

function listenToShortcuts(player: ReplayPlayer) {
  const actions: Record<string, () => void> = {
    ' ': player.toggle,
    ArrowLeft: () => player.skip(-SKIP_SECONDS),
    ArrowRight: () => player.skip(SKIP_SECONDS),
    ',': () => player.step(-1),
    '.': () => player.step(1),
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = actions[event.key];
    if (!action) return;
    // Space presses the focused button or link, as everywhere else.
    if (event.key === ' ' && (event.target as Element).closest('button, a')) return;
    event.preventDefault();
    action();
  };
  document.addEventListener('keydown', onKeyDown);
  return () => document.removeEventListener('keydown', onKeyDown);
}

/** Shown on a board once the match is over. Small, so the final stack stays visible. */
function Verdict({ player, isWinner }: { player: ReplayPlayer; isWinner: boolean }) {
  const isAtEnd = useSyncExternalStore(player.subscribe, player.getIsAtEnd);
  if (!isAtEnd) return null;
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <Panel>
        <p role="status" className="px-1 font-pixel text-3xl">
          {isWinner ? 'Won' : 'Lost'}
        </p>
      </Panel>
    </div>
  );
}

export default function ReplayScreen({ replay, start }: { replay: Replay; start: number }) {
  const [player] = useState(() => new ReplayPlayer(replay, start));
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) player.play();
    const stopListening = listenToShortcuts(player);
    return () => {
      stopListening();
      player.pause();
    };
  }, [player]);

  const names = replay.players.map(({ id }) => displayName(id));
  return (
    <div className="flex flex-col items-center gap-5 px-3 py-4 sm:px-6">
      <header className="flex w-full max-w-[1120px] flex-wrap items-baseline justify-between gap-x-6">
        <Link to="/replays" className="underline decoration-2 underline-offset-4">
          All replays
        </Link>
        <h1>
          {names.join(' against ')},{' '}
          <time dateTime={replay.playedAt}>{formatDate(replay.playedAt)}</time>
        </h1>
      </header>

      <div className="flex items-start justify-center gap-x-3 lg:gap-x-10">
        {([0, 1] as const).map((index) => (
          <ReplaySide key={index} side={player.sides[index]} index={index} name={names[index]}>
            <Verdict player={player} isWinner={replay.winnerId === replay.players[index].id} />
          </ReplaySide>
        ))}
      </div>

      <PlaybackBar player={player} />
    </div>
  );
}
