import { Emitter } from '@/game/emitter';
import type { MessageHandler, WsMessage } from '@/game/protocol';

const MAX_RECONNECT_ATTEMPTS = 5;

export type SocketStatus = 'connecting' | 'open' | 'closed';

/** WebSocket to the game server. Reconnects with backoff until it is closed on purpose. */
export class GameSocket extends Emitter {
  private readonly url: string;
  private readonly onMessage: MessageHandler;
  private socket: WebSocket | null = null;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private status: SocketStatus = 'connecting';

  constructor(url: string, onMessage: MessageHandler) {
    super();
    this.url = url;
    this.onMessage = onMessage;
  }

  getStatus = () => this.status;

  connect() {
    const ws = new WebSocket(this.url);
    this.socket = ws;
    this.setStatus('connecting');

    ws.onopen = () => {
      if (this.socket !== ws) return;
      this.reconnectAttempts = 0;
      this.setStatus('open');
    };
    ws.onmessage = (event) => {
      if (this.socket !== ws) return;
      let msg: WsMessage;
      try {
        msg = JSON.parse(event.data);
      } catch (err) {
        console.error('[ws] invalid message', event.data, err);
        return;
      }
      this.onMessage(msg);
    };
    ws.onclose = (event) => {
      if (this.socket !== ws) return; // closed on purpose, or already replaced
      this.socket = null;
      // Nobody is looking at a hidden tab, so it does not use up its attempts.
      const canRetry = document.hidden || this.reconnectAttempts < MAX_RECONNECT_ATTEMPTS;
      if (event.code !== 1000 && canRetry) {
        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 10000);
        if (!document.hidden) this.reconnectAttempts++;
        this.setStatus('connecting');
        this.reconnectTimeout = setTimeout(() => this.connect(), delay);
      } else {
        this.setStatus('closed');
      }
    };
  }

  /** Connects at once instead of waiting for the next attempt, or for one that hangs. */
  retryNow = () => {
    if (this.status !== 'open') this.reconnect();
  };

  /** Drops the connection, if any, and makes a new one. */
  reconnect = () => {
    this.close();
    this.connect();
  };

  close() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = null;
    this.reconnectAttempts = 0;
    const ws = this.socket;
    this.socket = null;
    ws?.close(1000, 'Leaving match');
  }

  send = (msg: WsMessage) => {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(msg));
    else console.warn('[ws] cannot send, socket not open');
  };

  private setStatus(status: SocketStatus) {
    if (this.status === status) return;
    this.status = status;
    this.emit();
  }
}
