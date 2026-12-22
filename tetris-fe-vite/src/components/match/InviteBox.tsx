import { useState } from 'react';
import Button from '@/components/ui/Button';

/** The room code and a link that brings a friend straight into this room. */
export default function InviteBox({ roomId }: { roomId: string }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const link = window.location.href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopyState('copied');
    } catch {
      // Browsers only allow copying on https and localhost.
      setCopyState('failed');
    }
  };

  return (
    <>
      <p className="text-3xl font-medium tracking-wider select-all">{roomId}</p>
      {copyState === 'failed' ? (
        <p className="text-sm break-all select-all">{link}</p>
      ) : (
        <Button className="px-2!" onClick={copy}>
          {copyState === 'copied' ? 'Link copied' : 'Copy link'}
        </Button>
      )}
    </>
  );
}
