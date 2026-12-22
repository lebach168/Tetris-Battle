import { Link } from '@tanstack/react-router';
import { buttonClass } from '@/components/ui/button-class';
import StatusPage from '@/components/ui/StatusPage';

export default function NotFoundPage() {
  return (
    <StatusPage title="404" text="This page does not exist.">
      <Link to="/" className={buttonClass()}>
        Back to home
      </Link>
    </StatusPage>
  );
}
