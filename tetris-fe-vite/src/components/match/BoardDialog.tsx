import type { ReactNode } from 'react';
import Panel from '@/components/ui/Panel';

/** A box over a board, for anything that is not play. */
export default function BoardDialog({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-2 sm:p-3">
      <Panel className="w-full max-w-[256px]">
        <div className="flex flex-col gap-3 text-center" role="status">
          <h2 className="font-pixel text-3xl">{title}</h2>
          {text && <p className="text-[15px]">{text}</p>}
          {children}
        </div>
      </Panel>
    </div>
  );
}
