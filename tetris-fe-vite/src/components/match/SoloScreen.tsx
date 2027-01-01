import { Link } from '@tanstack/react-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Controls from '@/components/Controls';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import { formatTime, getSoloBest } from '@/game/records';
import { SOLO_GOAL, SoloSession } from '@/game/solo-session';
import { useEngine } from '@/hooks/useEngine';
import { useSettings } from '@/hooks/useSettings';
import BoardDialog from './BoardDialog';
import PlayerSide from './PlayerSide';
import ResultStats from './ResultStats';

function SoloDialog({ session, onRestart }: { session: SoloSession; onRestart: () => void }) {
  const { engine } = session;
  const phase = useEngine(engine, engine.getPhase);
  const countdown = useSyncExternalStore(session.subscribe, session.getCountdown);
  const result = useSyncExternalStore(session.subscribe, session.getResult);

  if (phase === 'playing') return null;
  if (phase === 'idle') {
    return (
      <p
        role="status"
        className="absolute inset-0 flex items-center justify-center font-pixel text-9xl text-(--on-board)"
      >
        {countdown}
      </p>
    );
  }
  if (phase === 'paused') {
    return (
      <BoardDialog title="Paused">
        <Button onClick={engine.unpause}>Resume</Button>
        <Button tone="ground" onClick={onRestart}>
          Restart
        </Button>
        <Link to="/" className={buttonClass('ground')}>
          Quit
        </Link>
      </BoardDialog>
    );
  }

  let text = 'Your stack reached the top.';
  if (result?.cleared) text = result.isBest ? 'That is your best time.' : 'All lines cleared.';
  return (
    <BoardDialog title={result?.cleared ? 'Finished' : 'Game over'} text={text}>
      <ResultStats engine={engine} />
      <Button onClick={onRestart}>Play again</Button>
      <Link to="/" className={buttonClass('ground')}>
        Home
      </Link>
    </BoardDialog>
  );
}

function SoloGame({ onRestart }: { onRestart: () => void }) {
  const [session] = useState(() => new SoloSession());
  const { look } = useSettings();
  const [best] = useState(getSoloBest);
  useEffect(() => session.open(), [session]);

  return (
    <div className="flex flex-wrap items-start justify-center gap-x-[72px] gap-y-8 px-3 py-6 sm:px-8">
      <PlayerSide engine={session.engine} name="Solo" goal={SOLO_GOAL}>
        <SoloDialog session={session} onRestart={onRestart} />
      </PlayerSide>
      <section className="w-[252px]">
        <h1 className="font-pixel text-[22px] leading-7">Clear {SOLO_GOAL} lines</h1>
        <p className="mt-2.5">Get there as fast as you can.</p>
        <p className="mt-2 text-ink-soft">
          {best === null ? 'No best time yet.' : `Best time: ${formatTime(best)}`}
        </p>
        <Controls className={`mt-6 gap-y-2 ${look === 'gameboy' ? 'sm:hidden' : ''}`} />
      </section>
    </div>
  );
}

export default function SoloScreen() {
  const [round, setRound] = useState(0);
  return <SoloGame key={round} onRestart={() => setRound(round + 1)} />;
}
