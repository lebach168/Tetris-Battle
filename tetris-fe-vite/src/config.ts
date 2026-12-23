/** Override with VITE_WS_URL, for example in .env.local. */
export const WS_URL: string = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080';
