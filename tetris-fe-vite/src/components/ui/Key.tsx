/** A keyboard key. */
export default function Key({ children }: { children: string }) {
  return (
    <kbd className="min-w-8 border-2 border-line bg-surface px-1.5 text-center font-sans leading-6">
      {children}
    </kbd>
  );
}
