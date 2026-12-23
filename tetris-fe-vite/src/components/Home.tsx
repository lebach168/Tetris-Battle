import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import BoardCanvas from '@/components/match/BoardCanvas';
import { buttonClass } from '@/components/ui/button-class';
import { DemoBoard } from '@/game/demo';
import { formatTime, getSoloBest } from '@/game/records';
import { PLAYER_PALETTE } from '@/game/renderer';

function Demo() {
  const [demo] = useState(() => new DemoBoard());
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return demo.play();
  }, [demo]);
  return (
    <BoardCanvas
      source={demo}
      palette={PLAYER_PALETTE}
      label="A board playing by itself"
      className="w-[min(var(--board-width),300px)]"
    />
  );
}

export default function Home() {
  const [best] = useState(getSoloBest);
  return (
    <div className="mx-auto flex w-full max-w-[980px] flex-wrap items-center justify-center gap-x-24 gap-y-10 px-4 py-10 sm:px-6">
      <div className="w-full max-w-[460px]">
        <h1 className="font-pixel text-6xl leading-none sm:text-8xl">
          Tetris
          <br />
          Battle
        </h1>
        <p className="mt-6 max-w-[38ch] text-lg">
          Two players, two boards. Clear lines to bury the other side in garbage.
        </p>
        <div className="mt-8 flex max-w-80 flex-col gap-3">
          <Link to="/room" className={buttonClass()}>
            Play online
          </Link>
          <Link to="/solo" className={buttonClass('surface')}>
            Play solo
          </Link>
          <Link to="/about" className={buttonClass('surface')}>
            How to play
          </Link>
        </div>
        {best !== null && (
          <p className="mt-6 text-ink-soft">Your best solo time is {formatTime(best)}.</p>
        )}
      </div>
      <Demo />
    </div>
  );
}
