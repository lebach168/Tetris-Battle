const CONTROLS = [
  ['← →', 'Move'],
  ['↓', 'Soft drop'],
  ['↑', 'Rotate'],
  ['Space', 'Hard drop'],
  ['Z', 'Rotate back'],
  ['C', 'Hold'],
];

export default function Controls({ className = '' }: { className?: string }) {
  return (
    <ul
      aria-label="Controls"
      className={`grid grid-cols-[auto_auto] justify-between gap-2 text-sm ${className}`}
    >
      {CONTROLS.map(([key, action]) => (
        <li key={key} className="flex items-center gap-2 whitespace-nowrap">
          <kbd className="min-w-8 border-2 border-line bg-surface px-1.5 text-center font-sans leading-6">
            {key}
          </kbd>
          {action}
        </li>
      ))}
    </ul>
  );
}
