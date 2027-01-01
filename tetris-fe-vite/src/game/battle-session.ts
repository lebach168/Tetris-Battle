import { BattleEngine } from '@/game/battle-engine';
import { OpponentView } from '@/game/opponent';
import type { WsMessage } from '@/game/protocol';
import { GameSocket } from '@/game/socket';

/** Everything one match needs: the socket, the player's engine, and the opponent's board. */
export class BattleSession {
  readonly socket: GameSocket;
  readonly engine: BattleEngine;
  readonly opponent = new OpponentView();

  constructor(url: string) {
    this.socket = new GameSocket(url, this.handleMessage);
    this.engine = new BattleEngine(this.socket.send, { onStalled: this.socket.reconnect });
  }

  open = () => {
    const unsubscribe = this.socket.subscribe(this.handleStatus);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('online', this.socket.retryNow);
    this.socket.connect();
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', this.handleVisibility);
      window.removeEventListener('online', this.socket.retryNow);
      this.engine.dispose();
      this.socket.close();
    };
  };

  private handleStatus = () => {
    if (this.socket.getStatus() !== 'open') {
      this.engine.disconnect();
      return;
    }
    // Also brings a reloaded page back into its match. Without a match nothing answers.
    this.sendPresence();
    this.engine.resync();
  };

  /** The match goes on while the tab is hidden. The server only tells the opponent. */
  private handleVisibility = () => {
    if (this.socket.getStatus() === 'open') this.sendPresence();
    else if (!document.hidden) this.socket.retryNow();
  };

  private sendPresence() {
    this.socket.send({ type: document.hidden ? 'away' : 'back' });
  }

  private handleMessage = (msg: WsMessage) => {
    if (msg.type === 'opponent') this.opponent.handleMessage(msg);
    else this.engine.handleMessage(msg);
  };
}
