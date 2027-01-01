import { useSyncExternalStore } from 'react';
import Button from '@/components/ui/Button';
import Key from '@/components/ui/Key';
import Panel from '@/components/ui/Panel';
import { type ReplayPlayer, SPEEDS } from '@/game/replay/replay-player';
import { TICKS_PER_SECOND } from '@/game/replay/simulator';
import { useCopy } from '@/hooks/useCopy';
import { formatClock } from '@/utils/format';
import Timeline from './Timeline';

const PLAY_ICON = 'M1 0h2v7h-2zM3 1h1v5h-1zM4 2h1v3h-1zM5 3h1v1h-1z';
const PAUSE_ICON = 'M1 0h2v7h-2zM4 0h2v7h-2z';

const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['← →', 'Skip 5 seconds'],
  [', .', 'One frame'],
];

function PlayButton({ player }: { player: ReplayPlayer }) {
  const isPlaying = useSyncExternalStore(player.subscribe, player.getIsPlaying);
  const isAtEnd = useSyncExternalStore(player.subscribe, player.getIsAtEnd);
  let label = isPlaying ? 'Pause' : 'Play';
  if (isAtEnd) label = 'Again';
  return (
    <Button className="w-32" onClick={player.toggle}>
      <svg aria-hidden="true" viewBox="0 0 7 7" shapeRendering="crispEdges" className="size-3.5">
        <path fill="currentColor" d={isPlaying ? PAUSE_ICON : PLAY_ICON} />
      </svg>
      {label}
    </Button>
  );
}

function Clock({ player }: { player: ReplayPlayer }) {
  const seconds = useSyncExternalStore(player.subscribe, () =>
    Math.floor(player.getFrame() / TICKS_PER_SECOND),
  );
  return (
    <p className="text-xl leading-7 font-medium whitespace-nowrap tabular-nums">
      {formatClock(seconds)}
      <span className="text-ink-soft"> / {formatClock(player.frames / TICKS_PER_SECOND)}</span>
    </p>
  );
}

function SpeedButtons({ player }: { player: ReplayPlayer }) {
  const speed = useSyncExternalStore(player.subscribe, player.getSpeed);
  return (
    <div role="group" aria-label="Speed" className="flex gap-1.5">
      {SPEEDS.map((option) => (
        <Button
          key={option}
          tone={option === speed ? 'primary' : 'ground'}
          className="px-3! font-sans! text-lg! font-medium"
          aria-pressed={option === speed}
          onClick={() => player.setSpeed(option)}
        >
          {option}x
        </Button>
      ))}
    </div>
  );
}

/** Copies a link that opens the replay at the current second. */
function CopyMoment({ player }: { player: ReplayPlayer }) {
  const { copyState, copy } = useCopy();
  const copyLink = () => {
    const link = new URL(window.location.pathname, window.location.origin);
    link.searchParams.set('t', String(Math.floor(player.getFrame() / TICKS_PER_SECOND)));
    return copy(link.href);
  };
  const labels = { idle: 'Copy link', copied: 'Link copied', failed: 'Copy failed' };
  return (
    <Button tone="ground" className="w-36 px-2!" onClick={copyLink}>
      {labels[copyState]}
    </Button>
  );
}

export default function PlaybackBar({ player }: { player: ReplayPlayer }) {
  return (
    <div className="w-full max-w-[1120px]">
      <Panel>
        <Timeline player={player} />
        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <PlayButton player={player} />
          <Clock player={player} />
          <div className="flex gap-1.5">
            <Button tone="ground" className="px-3!" onClick={player.previousAttack}>
              Previous attack
            </Button>
            <Button tone="ground" className="px-3!" onClick={player.nextAttack}>
              Next attack
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2.5 lg:ml-auto">
            <SpeedButtons player={player} />
            <CopyMoment player={player} />
          </div>
        </div>
      </Panel>
      <div className="mt-3 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm text-ink-soft">
        <p>Coloured shapes show how tall each stack was. Dark marks are attacks.</p>
        <ul aria-label="Shortcuts" className="hidden gap-5 lg:flex">
          {SHORTCUTS.map(([key, action]) => (
            <li key={action} className="flex items-center gap-2">
              <Key>{key}</Key>
              {action}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
