import Key from '@/components/ui/Key';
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
          <Key>{key}</Key>
          {action}
        </li>
      ))}
    </ul>
  );
}
