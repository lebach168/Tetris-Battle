import { createFileRoute } from '@tanstack/react-router';
import Controls from '@/components/Controls';

export const Route = createFileRoute('/about')({
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-14 sm:px-6">
      <h1 className="font-pixel text-5xl">How to play</h1>
      <p className="mt-4">
        Two players race on separate boards. Clearing lines sends grey garbage rows to the other
        side. The first stack to reach the top loses.
      </p>
      <h2 className="mt-9 mb-4 font-pixel text-2xl">Controls</h2>
      <Controls className="max-w-80 gap-y-3" />
    </div>
  );
}
