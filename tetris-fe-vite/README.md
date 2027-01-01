# Tetris Battle frontend

React, TypeScript and Vite. The game itself is plain TypeScript in `src/game`, drawn on canvas.
React only renders what is around it.

## Run it

Needs Node 22.22.1 or newer and the game server on port 8080.

```sh
npm install
npm run dev      # http://localhost:3000
```

The browser reaches the game server through `/api` on the same address, for both HTTP and
WebSocket. Vite forwards it. To let someone on your network join, run `npm run dev -- --host` and
send them the room link with your network address.

| Variable                      | Use                                                           |
| ----------------------------- | ------------------------------------------------------------- |
| `GAME_SERVER`                 | Where Vite forwards `/api`. Default `http://localhost:8080`.  |
| `VITE_API_URL`, `VITE_WS_URL` | Skip `/api` and call the server directly. It then needs CORS. |

A production build is static files, so its host has to forward `/api` to the game server too.

## Replays

The server cannot record matches yet, so `/replays` shows sample matches from `src/mocks`. To switch
to real ones, change the two functions in `src/api/replays.ts` and delete `src/mocks`. The data they
must return is described in `src/game/replay/types.ts`: the piece list, the inputs per frame, and
the garbage rows with the frame they landed on.

## Check it

```sh
npm run typecheck
npm run lint
npm run build
```
