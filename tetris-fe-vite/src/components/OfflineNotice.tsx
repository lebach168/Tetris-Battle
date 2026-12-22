import { Link } from '@tanstack/react-router';
import Button from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import StatusPage from '@/components/ui/StatusPage';

export default function OfflineNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <StatusPage
      title="Server offline"
      text="The game server is not answering, so there are no online matches right now. Solo still works."
    >
      <Button onClick={onRetry}>Try again</Button>
      <Link to="/solo" className={buttonClass('surface')}>
        Play solo
      </Link>
    </StatusPage>
  );
}
