import { useState } from 'react';

export type CopyState = 'idle' | 'copied' | 'failed';

export function useCopy() {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      // Browsers only allow copying on https and localhost.
      setCopyState('failed');
    }
  };
  return { copyState, copy };
}
