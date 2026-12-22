import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { isFullFor, listRooms } from '@/api/rooms';
import MatchScreen from '@/components/match/MatchScreen';
import OfflineNotice from '@/components/OfflineNotice';
import { buttonClass } from '@/components/ui/button-class';
import StatusPage from '@/components/ui/StatusPage';
import { getPlayerId } from '@/game/player';

export const Route = createFileRoute('/match/$id')({
  // Checked here because the server lets a third player into the socket.
  loader: async ({ params }) => {
    const room = (await listRooms()).find(({ id }) => id === params.id);
    return { isFull: isFullFor(room, getPlayerId()) };
  },
  component: MatchPage,
  errorComponent: MatchError,
});

function MatchError() {
  const router = useRouter();
  return <OfflineNotice onRetry={() => router.invalidate()} />;
}

function MatchPage() {
  const { id } = Route.useParams();
  const { isFull } = Route.useLoaderData();
  if (isFull) {
    return (
      <StatusPage title="Room is full" text={`Two players are already in room ${id}.`}>
        <Link to="/room" className={buttonClass()}>
          Pick another room
        </Link>
      </StatusPage>
    );
  }
  return <MatchScreen key={id} roomId={id} />;
}
