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
    this.engine = new BattleEngine(this.socket.send);
  }

  open = () => {
    this.socket.connect();
    return () => {
      this.engine.dispose();
      this.socket.close();
    };
  };

  private handleMessage = (msg: WsMessage) => {
    if (msg.type === 'opponent') this.opponent.handleMessage(msg);
    else this.engine.handleMessage(msg);
  };
}
