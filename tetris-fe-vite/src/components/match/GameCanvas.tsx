import { useEffect, useRef } from 'react';

/**
 * Canvas that redraws itself when `subscribe` fires or its size changes, without
 * going through a React render. Pass a stable `draw` and `subscribe`.
 */
export default function GameCanvas({
  draw,
  subscribe,
  label,
  className = '',
}: {
  draw: (ctx: CanvasRenderingContext2D) => void;
  subscribe: (listener: () => void) => () => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const render = () => draw(ctx);
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      render();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const unsubscribe = subscribe(render);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [draw, subscribe]);

  return <canvas ref={ref} role="img" aria-label={label} className={`block ${className}`} />;
}
