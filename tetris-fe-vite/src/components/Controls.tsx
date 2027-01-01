import { useControls } from '@/hooks/useControls';

export default function Controls({ className = 'gap-y-2' }: { className?: string }) {
  const controls = useControls();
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
