// By default everything goes to /api on this site, which Vite forwards to the
// game server (see vite.config.ts). Override both when the server lives elsewhere.
const sameOriginWs = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/api`;

export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api';
export const WS_URL: string = import.meta.env.VITE_WS_URL ?? sameOriginWs;
