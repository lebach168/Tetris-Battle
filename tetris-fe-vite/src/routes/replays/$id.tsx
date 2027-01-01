import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { getReplay } from '@/api/replays';
import OfflineNotice from '@/components/OfflineNotice';
import ReplayScreen from '@/components/replay/ReplayScreen';
import { buttonClass } from '@/components/ui/button-class';
import StatusPage from '@/components/ui/StatusPage';

export const Route = createFileRoute('/replays/$id')({
  /** `t` is the second to start from, for links to a moment. */
  validateSearch: (search: Record<string, unknown>): { t?: number } => {
    const seconds = Number(search.t);
    return seconds > 0 ? { t: seconds } : {};
  },
  loader: ({ params }) => getReplay(params.id),
  component: ReplayPage,
  errorComponent: ReplayError,
});

function ReplayError() {
  const router = useRouter();
  return <OfflineNotice onRetry={() => router.invalidate()} />;
}

function ReplayPage() {
  const replay = Route.useLoaderData();
  const { t = 0 } = Route.useSearch();
  if (!replay) {
    return (
      <StatusPage title="Replay not found" text="The link may be wrong, or the replay is gone.">
        <Link to="/replays" className={buttonClass()}>
          All replays
        </Link>
      </StatusPage>
    );
  }
  return <ReplayScreen key={`${replay.id}-${t}`} replay={replay} start={t} />;
}
