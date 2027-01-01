import { createFileRoute, useRouter } from '@tanstack/react-router';
import { listReplays } from '@/api/replays';
import OfflineNotice from '@/components/OfflineNotice';
import ReplayList from '@/components/replay/ReplayList';
import { getPlayerId } from '@/game/player';

export const Route = createFileRoute('/replays/')({
  loader: async () => ({ replays: await listReplays(), myId: getPlayerId() }),
  component: ReplaysPage,
  errorComponent: ReplaysError,
});

function ReplaysError() {
  const router = useRouter();
  return <OfflineNotice onRetry={() => router.invalidate()} />;
}

function ReplaysPage() {
  const { replays, myId } = Route.useLoaderData();
  return <ReplayList replays={replays} myId={myId} />;
}
