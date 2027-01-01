import { type ReactNode, useSyncExternalStore } from 'react';
import BoardCanvas from '@/components/match/BoardCanvas';
import PieceBox from '@/components/match/PieceBox';
import PlayerName from '@/components/match/PlayerName';
import Stat from '@/components/match/Stat';
import { OPPONENT_PALETTE, PLAYER_PALETTE } from '@/game/renderer';
import type { PlaybackSide } from '@/game/replay/playback-side';

const LOOKS = [
  { palette: PLAYER_PALETTE, color: 'bg-you', order: '' },
  // The second player is mirrored, so the two boards face each other.
  { palette: OPPONENT_PALETTE, color: 'bg-opp', order: 'lg:flex-row-reverse' },
];

/** One player's board with their pieces and numbers. `children` go over the board. */
export default function ReplaySide({
  side,
  index,
  name,
  children,
}: {
  side: PlaybackSide;
  index: 0 | 1;
  name: string;
  children?: ReactNode;
}) {
  const { palette, color, order } = LOOKS[index];
  const hold = useSyncExternalStore(side.subscribe, side.getHold);
  const first = useSyncExternalStore(side.subscribe, () => side.getNext(1));
  const second = useSyncExternalStore(side.subscribe, () => side.getNext(2));
  const third = useSyncExternalStore(side.subscribe, () => side.getNext(3));
  const lines = useSyncExternalStore(side.subscribe, side.getLines);
  const sent = useSyncExternalStore(side.subscribe, side.getSent);

  return (
    <section aria-label={name} className={`flex flex-col gap-3 lg:flex-row lg:gap-5 ${order}`}>
      <div className="order-last flex gap-6 lg:order-none lg:w-[108px] lg:flex-col">
        <div className="hidden lg:block">
          <PieceBox title="Hold" pieces={[hold]} palette={palette} />
        </div>
        <Stat title="Lines">{lines}</Stat>
        <Stat title="Sent">{sent}</Stat>
      </div>
      <div>
        <PlayerName name={name} color={color} />
        <BoardCanvas
          source={side}
          palette={palette}
          label={`${name}'s board`}
          className="w-(--replay-board-width)"
        >
          {children}
        </BoardCanvas>
      </div>
      <div className="hidden lg:block">
        <PieceBox title="Next" pieces={[first, second, third]} palette={palette} />
      </div>
    </section>
  );
}
