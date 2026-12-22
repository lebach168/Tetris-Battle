import { BattleEngine } from '@/game/battle-engine';
import { generateBlocks_7bag } from '@/game/board';
import { Emitter } from '@/game/emitter';
import type { WsMessage } from '@/game/protocol';
import { saveSoloTime } from '@/game/records';

export const SOLO_GOAL = 40;
const COUNTDOWN_SECONDS = 3;
const PIECES = 5000;

export type SoloResult = { cleared: boolean; isBest: boolean };

/** Race to clear 40 lines. Runs the match engine with no server behind it. */
export class SoloSession extends Emitter {
  readonly engine: BattleEngine;
  private countdown = COUNTDOWN_SECONDS;
  private countdownTimer: ReturnType<typeof setInterval> | null = null;
  private result: SoloResult | null = null;

  constructor() {
    super();
    this.engine = new BattleEngine(this.answer);
  }

  getCountdown = () => this.countdown;
  getResult = () => this.result;

  open = () => {
    const unsubscribe = this.engine.subscribe(this.checkResult);
    // Without a server to keep time, the game waits while the tab is hidden.
    const onVisibility = () => {
      if (document.hidden && this.engine.getPhase() === 'playing') this.engine.pause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.engine.start();

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
      this.stopCountdown();
      this.engine.dispose();
    };
  };

  /** Plays the server's part: a start request gets a piece list and a start time. */
  private answer = (msg: WsMessage) => {
    if (msg.type !== 'ready') return;
    this.startCountdown();
    this.engine.handleMessage({
      type: 'start',
      payload: {
        startAt: Date.now() + COUNTDOWN_SECONDS * 1000,
        listBlock: generateBlocks_7bag(PIECES),
      },
    });
  };

  private startCountdown() {
    this.stopCountdown();
    this.countdown = COUNTDOWN_SECONDS;
    this.countdownTimer = setInterval(() => {
      this.countdown = Math.max(1, this.countdown - 1);
      this.emit();
    }, 1000);
  }

  private stopCountdown() {
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    this.countdownTimer = null;
  }

  private checkResult = () => {
    if (this.engine.getPhase() !== 'idle') this.stopCountdown();
    if (this.result) return;

    const cleared = this.engine.getLines() >= SOLO_GOAL;
    if (!cleared && this.engine.getPhase() !== 'over') return;

    this.result = { cleared, isBest: cleared && saveSoloTime(this.engine.getMilliseconds()) };
    this.engine.finish();
    this.emit();
  };
}
