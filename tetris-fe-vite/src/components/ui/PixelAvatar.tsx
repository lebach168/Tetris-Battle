/** Small mirrored pixel face, always the same for the same id. */
export default function PixelAvatar({ id, className = '' }: { id: string; className?: string }) {
  let hash = 7;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;

  let path = '';
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 2; x++) {
      const filled = (y === 1 && x === 1) || (hash >> (y * 2 + x)) & 1;
      if (filled) path += `M${x} ${y}h1v1h-1zM${3 - x} ${y}h1v1h-1z`;
    }
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 4 4"
      shapeRendering="crispEdges"
      className={`size-6 shrink-0 ${className}`}
    >
      <path fill="currentColor" d={path} />
    </svg>
  );
}
