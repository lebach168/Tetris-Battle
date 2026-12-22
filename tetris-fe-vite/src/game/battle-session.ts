import { BattleEngine } from '@/game/battle-engine';
import { Emitter } from '@/game/emitter';
import { OpponentView } from '@/game/opponent';
import type { WsMessage } from '@/game/protocol';
import { GameSocket } from '@/game/socket';

/** Everything one match needs: the socket, the player's engine, and the opponent's board. */
export class BattleSession extends Emitter {
  readonly socket: GameSocket;
  readonly engine: BattleEngine;
  readonly opponent = new OpponentView();
  private startRefused = false;

  constructor(url: string) {
    super();
    this.socket = new GameSocket(url, this.handleMessage);
    this.engine = new BattleEngine(this.socket.send);
  }

  /** True after the server turned down a start, which it does while a seat is empty. */
  isStartRefused = () => this.startRefused;

  open = () => {
    this.socket.connect();
    return () => {
      this.engine.dispose();
      this.socket.close();
    };
  };

  private handleMessage = (msg: WsMessage) => {
    if (msg.type === 'opponent') {
      this.opponent.handleMessage(msg);
      return;
    }
    if (msg.type === 'start') {
      this.startRefused = msg.error !== undefined;
      this.emit();
    }
    this.engine.handleMessage(msg);
  };
}
