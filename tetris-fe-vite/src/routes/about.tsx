import { createFileRoute, Link } from '@tanstack/react-router';
import Controls from '@/components/Controls';
import { buttonClass } from '@/components/ui/button-class';

// Rows sent, from CalculateGarbageRows on the server.
const ATTACKS = [
  ['One line', '0'],
  ['Two lines', '1'],
  ['Three lines', '2'],
  ['Four lines', '5'],
  ['Clear right after a clear', '+1'],
  ['Empty the whole board', '+4'],
];

export const Route = createFileRoute('/about')({
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-14 sm:px-6">
      <h1 className="font-pixel text-5xl">How to play</h1>
      <p className="mt-4">
        Two players race on separate boards. Clearing lines sends grey garbage rows to the other
        side. The first stack to reach the top loses.
      </p>

      <h2 className="mt-9 mb-3 font-pixel text-2xl">Sending garbage</h2>
      <ul className="max-w-80">
        {ATTACKS.map(([clear, rows]) => (
          <li key={clear} className="flex justify-between border-b-2 border-ground-deep py-2">
            {clear}
            <span className="font-pixel text-xl leading-6">{rows}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        Rows add up while you keep clearing with every piece. They are sent when a piece lands
        without clearing a line, and reach the other board a moment later.
      </p>

      <h2 className="mt-9 mb-4 font-pixel text-2xl">Controls</h2>
      <Controls className="max-w-80 gap-y-3" />
      <Link to="/settings" className={`mt-6 ${buttonClass('surface')}`}>
        Change keys
      </Link>

      <h2 className="mt-9 mb-3 font-pixel text-2xl">Solo</h2>
      <p>Clear 40 lines as fast as you can. Your best time is kept in this browser.</p>
      <Link to="/solo" className={`mt-4 ${buttonClass()}`}>
        Play solo
      </Link>
    </div>
  );
}
