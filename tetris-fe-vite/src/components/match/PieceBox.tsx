import { useCallback } from 'react';
import { drawPiece, PLAYER_PALETTE } from '@/game/renderer';
import type { Tetromino } from '@/game/tetris';
import GameCanvas from './GameCanvas';

const PIECE_NAMES = ['empty', 'I', 'O', 'T', 'Z', 'L', 'S', 'J'];

// A piece only changes through props, so there is nothing to subscribe to.
const noUpdates = () => () => {};

function Piece({ piece }: { piece: Tetromino | 0 }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawPiece(ctx, piece, PLAYER_PALETTE),
    [piece],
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
}: {
  title: string;
  pieces: Array<Tetromino | 0>;
}) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2.5 font-pixel text-lg leading-7">{title}</h2>
      <div className="w-20 border-[6px] border-ink-soft bg-black sm:w-[108px]">
        {pieces.map((piece, i) => (
          <Piece key={i} piece={piece} />
        ))}
      </div>
    </section>
  );
}
