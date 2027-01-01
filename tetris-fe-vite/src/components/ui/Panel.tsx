import type { ReactNode } from 'react';

/** Flat box with a solid outline and pixel-cut corners. */
export default function Panel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`panel notch bg-line p-[3px] ${className}`}>
      <div className="notch h-full bg-surface p-4">{children}</div>
    </div>
  );
}
