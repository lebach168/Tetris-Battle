import { useCallback } from 'react';
import { drawPiece, type Palette, PLAYER_PALETTE } from '@/game/renderer';
import type { Tetromino } from '@/game/tetris';
import { useSettings } from '@/hooks/useSettings';
import GameCanvas from './GameCanvas';

const PIECE_NAMES = ['empty', 'I', 'O', 'T', 'Z', 'L', 'S', 'J'];

// A piece only changes through props, so there is nothing to subscribe to.
const noUpdates = () => () => {};

function Piece({ piece, palette }: { piece: Tetromino | 0; palette: Palette }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawPiece(ctx, piece, palette),
    [piece, palette],
  );
  return (
    <GameCanvas
      draw={draw}
      subscribe={noUpdates}
      label={PIECE_NAMES[piece]}
      className="aspect-[5/4] w-full"
    />
  );
}

export default function PieceBox({
  title,
  pieces,
  palette = PLAYER_PALETTE,
}: {
  title: string;
  pieces: Array<Tetromino | 0>;
  palette?: Palette;
}) {
  const { look } = useSettings();
  const frame = look === 'gameboy' ? 'border-[#191919]' : 'border-ink-soft';
  return (
    <section aria-label={title}>
      <h2 className="mb-2.5 font-pixel text-lg leading-7">{title}</h2>
      <div className={`w-20 border-[6px] bg-black sm:w-[108px] ${frame}`}>
        {pieces.map((piece, i) => (
          <Piece key={i} piece={piece} palette={palette} />
        ))}
      </div>
    </section>
  );
}
