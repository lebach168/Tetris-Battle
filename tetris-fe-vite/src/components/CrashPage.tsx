import Button from '@/components/ui/Button';
import StatusPage from '@/components/ui/StatusPage';

/** Shown instead of a blank page when a screen throws. */
export default function CrashPage() {
  return (
    <StatusPage title="Something broke" text="This screen ran into an error. Reloading may fix it.">
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </StatusPage>
  );
}
