import { type ReactNode, useCallback } from 'react';
import { drawBoard, type Palette } from '@/game/renderer';
import { settings } from '@/game/settings';
import type { BoardGrid } from '@/game/tetris';
import { useSettings } from '@/hooks/useSettings';
import GameCanvas from './GameCanvas';

type BoardSource = {
  getBoard: () => BoardGrid;
  subscribe: (listener: () => void) => () => void;
};

const FRAMES = {
  '8bit': 'border-[6px] border-t-0 border-ink-soft bg-black',
  gameboy: 'border-[6px] border-[#191919]',
};

/** A board in its frame, with an optional dialog over it. */
export default function BoardCanvas({
  source,
  palette,
  label,
  className,
  framed = true,
  children,
}: {
  source: BoardSource;
  palette: Palette;
  label: string;
  className: string;
  framed?: boolean;
  children?: ReactNode;
}) {
  const { look } = useSettings();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) =>
      drawBoard(ctx, source.getBoard(), palette, settings.get().showGhost),
    [source, palette],
  );
  return (
    <div data-look={look} className={`relative w-fit ${framed ? FRAMES[look] : ''}`}>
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
