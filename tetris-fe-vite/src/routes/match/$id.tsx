import { createFileRoute } from '@tanstack/react-router';
import { matchUrl } from '@/api/rooms';
import MatchScreen from '@/components/match/MatchScreen';

export const Route = createFileRoute('/match/$id')({
  component: MatchPage,
});

function MatchPage() {
  const url = matchUrl(Route.useParams().id);
  return <MatchScreen key={url} url={url} />;
}
