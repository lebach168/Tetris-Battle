import { useId, useMemo, useSyncExternalStore } from 'react';
import type { ReplayPlayer } from '@/game/replay/replay-player';
import { TICKS_PER_SECOND } from '@/game/replay/simulator';
import { BOARD_HEIGHT } from '@/game/tetris';
import { formatClock } from '@/utils/format';

const SLICES = 160;
/** Height of the strip between the two halves, in board rows. Attacks are marked on it. */
const STRIP = 14;
const HEIGHT = BOARD_HEIGHT * 2 + STRIP;
const COLORS = ['fill-you', 'fill-opp'];

/**
 * The whole match at a glance, and the slider to move through it. Each player's stack height
 * is drawn over time, one growing up and one growing down, with their attacks in between.
 */
export default function Timeline({ player }: { player: ReplayPlayer }) {
  const clipId = useId();
  const frame = useSyncExternalStore(player.subscribe, player.getFrame);

  const picture = useMemo(() => {
    const stacks = player.sides.map((side, index) =>
      side
        .getHeights(SLICES)
        .map((height, x) => {
          const y = index === 0 ? BOARD_HEIGHT - height : BOARD_HEIGHT + STRIP;
          return `M${x} ${y}h1v${height}h-1z`;
        })
        .join(''),
    );
    return (
      <>
        {stacks.map((path, index) => (
          <path key={index} d={path} className={COLORS[index]} />
        ))}
        {player.attacks.map(({ frame, rows, from }, i) => {
          const height = Math.min(STRIP / 2 - 1, 1 + rows);
          return (
            <rect
              key={i}
              x={(frame / player.frames) * SLICES - 0.4}
              y={BOARD_HEIGHT + STRIP / 2 - (from === 0 ? height : 0)}
              width={0.8}
              height={height}
              className="fill-ink"
            />
          );
        })}
      </>
    );
  }, [player]);

  const time = formatClock(frame / TICKS_PER_SECOND);
  return (
    <div className="relative h-20">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${SLICES} ${HEIGHT}`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="absolute inset-0 size-full"
      >
        <clipPath id={clipId}>
          <rect width={(frame / player.frames) * SLICES} height={HEIGHT} />
        </clipPath>
        <g className="opacity-40">{picture}</g>
        <g clipPath={`url(#${clipId})`}>{picture}</g>
      </svg>
      <input
        type="range"
        aria-label="Time in the match"
        aria-valuetext={time}
        min={0}
        max={player.frames}
        value={frame}
        onChange={(event) => player.seek(event.target.valueAsNumber)}
        className="playhead absolute inset-0 size-full"
      />
    </div>
  );
}
