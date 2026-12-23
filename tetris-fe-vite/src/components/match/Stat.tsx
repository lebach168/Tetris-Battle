import type { ReactNode } from 'react';

export default function Stat({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="font-pixel">
      <h2 className="text-lg leading-6">{title}</h2>
      <p className="text-[32px] leading-10 tabular-nums">{children}</p>
    </div>
  );
}
