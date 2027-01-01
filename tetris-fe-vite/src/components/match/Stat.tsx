import type { ReactNode } from 'react';

export default function Stat({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="stat font-pixel">
      <h2 className="text-lg leading-6">{title}</h2>
      <p className="text-2xl tabular-nums sm:text-[32px] sm:leading-10">{children}</p>
    </div>
  );
}
