import { type ReactNode, useCallback } from 'react';
import { drawBoard, type Palette } from '@/game/renderer';
import { settings } from '@/game/settings';
import type { BoardGrid } from '@/game/tetris';
import GameCanvas from './GameCanvas';

type BoardSource = {
  getBoard: () => BoardGrid;
  subscribe: (listener: () => void) => () => void;
};

/** A well: open at the top, with the board inside and an optional dialog over it. */
export default function BoardCanvas({
  source,
  palette,
  label,
  className,
  children,
}: {
  source: BoardSource;
  palette: Palette;
  label: string;
  className: string;
  children?: ReactNode;
}) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) =>
      drawBoard(ctx, source.getBoard(), palette, settings.get().showGhost),
    [source, palette],
  );
  return (
    <div className="relative w-fit border-[6px] border-t-0 border-ink-soft bg-black">
      <GameCanvas
        draw={draw}
        subscribe={source.subscribe}
        label={label}
        className={`aspect-[1/2] ${className}`}
      />
      {children}
    </div>
  );
}
