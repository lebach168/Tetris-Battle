import { getPlayerId } from '@/game/player';
import type { Replay, ReplaySummary } from '@/game/replay/types';

// The server has no replay endpoints yet, so both calls answer with sample matches.
async function loadSamples(): Promise<Replay[]> {
  const { sampleReplays } = await import('@/mocks/replays');
  return sampleReplays(getPlayerId());
}

/** The current player's matches, newest first. */
export async function listReplays(): Promise<ReplaySummary[]> {
  return (await loadSamples()).sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

/** One match with everything needed to play it back. Null when there is no such match. */
export async function getReplay(id: string): Promise<Replay | null> {
  return (await loadSamples()).find((replay) => replay.id === id) ?? null;
}
