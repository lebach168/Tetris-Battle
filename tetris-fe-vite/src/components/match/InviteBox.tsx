import Button from '@/components/ui/Button';
import { useCopy } from '@/hooks/useCopy';

/** The room code and a link that brings a friend straight into this room. */
export default function InviteBox({ roomId }: { roomId: string }) {
  const { copyState, copy } = useCopy();
  const link = window.location.href;

  return (
    <>
      <p className="text-3xl font-medium tracking-wider select-all">{roomId}</p>
      {copyState === 'failed' ? (
        <p className="text-sm break-all select-all">{link}</p>
      ) : (
        <Button className="px-2!" onClick={() => copy(link)}>
          {copyState === 'copied' ? 'Link copied' : 'Copy link'}
        </Button>
      )}
    </>
  );
}
