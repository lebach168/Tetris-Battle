import { keyLabel } from '@/game/settings';
import { useSettings } from '@/hooks/useSettings';

export default function Controls({ className = 'gap-y-2' }: { className?: string }) {
  const { keys } = useSettings();
  const controls = [
    [`${keyLabel(keys.left)} ${keyLabel(keys.right)}`, 'Move'],
    [keyLabel(keys.down), 'Soft drop'],
    [keyLabel(keys.rotate), 'Rotate'],
    [keyLabel(keys.space), 'Hard drop'],
    [keyLabel(keys.rrotate), 'Rotate back'],
    [keyLabel(keys.hold), 'Hold'],
    ['Esc', 'Pause'],
  ];
  return (
    <ul
      aria-label="Controls"
      className={`grid grid-cols-[auto_auto] justify-between gap-x-2 text-sm ${className}`}
    >
      {controls.map(([key, action]) => (
        <li key={action} className="flex items-center gap-2 whitespace-nowrap">
          <kbd className="min-w-8 border-2 border-line bg-surface px-1.5 text-center font-sans leading-6">
            {key}
          </kbd>
          {action}
        </li>
      ))}
    </ul>
  );
}
