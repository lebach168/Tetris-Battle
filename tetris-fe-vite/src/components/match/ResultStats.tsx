import type { BattleEngine } from '@/game/battle-engine';
import { formatTime } from '@/game/records';

/** Final numbers of a finished game. */
export default function ResultStats({ engine }: { engine: BattleEngine }) {
  const rows = [
    ['Time', formatTime(engine.getMilliseconds())],
    ['Lines', engine.getLines()],
    ['Pieces', engine.getPieces()],
  ];
  return (
    <dl className="border-y-2 border-ground py-1">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between">
          <dt>{label}</dt>
          <dd className="font-pixel text-xl leading-8 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
