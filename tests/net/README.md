# Multiplayer tests

| file | what it checks |
|---|---|
| `relay_select.py` | Which relay each kind of page uses. It loads the real `index.html` under production, `main`-alias, branch-preview, hash-preview and localhost hostnames; Playwright answers the requests locally, so nothing reaches the internet. It records every health check and websocket the page attempts. |
| `multiplayer.py` | Two or more browser clients against `mock_relay.py`: create, join, movement sync both ways, shots registering both ways, room isolation, leave, reconnect mid-match, host departure, and the 12-player cap. |
| `mock_relay.py` | Local stand-in for `server/src/index.js`, covering welcome/join/leave, host choice, relaying, the 12-player cap, the 16 000-character limit and name cleaning. `python3 tests/net/mock_relay.py 8787` runs it on its own; then open `http://127.0.0.1:8787/index.html?relay=ws://127.0.0.1:8787`. |

```
python3 tests/net/relay_select.py
python3 tests/net/multiplayer.py
```

## Relay rules (src/d3_net.js `relayInfo`)

1. `window.SZ_SERVER`, if set before the page loads, always wins (tools and local tests).
2. `?relay=<url>` on any page that is not production. Only `https`/`wss` hosts and `http`/`ws` on localhost are accepted.
3. Production pages (`strike-zone-delta.vercel.app`, `strike-zone-git-main-corvea-os.vercel.app`) use the production relay.
4. A Vercel branch preview `strike-zone-git-<branch>-corvea-os.vercel.app` uses the Cloudflare Worker Preview
   `https://<branch>-strike-zone-server.lachiejrobertson3.workers.dev`. Before connecting, it checks `/health`; if that fails, it
   shows a message and never falls back to production.
5. A Vercel preview URL that doesn't name a branch (a per-deployment hash URL) gets no relay, so online play is off.
6. Anything else (local file, localhost, other hosts) keeps the production relay, as before this change.

## Manual check on a preview (needs a normal browser; websockets can't be tested from the CI session)

Open two windows on the branch preview (logged in to Vercel if the preview is protected), then:

1. Open **Play online**. The message under the name box should read
   `Test server: <branch>-strike-zone-server.lachiejrobertson3.workers.dev`.
2. Window 1: enter a name and **Create room**. In DevTools → Network → WS, the socket must point at the
   `<branch>-strike-zone-server…` host, not `strike-zone-server…`.
3. Window 2: enter another name and the room code, then **Join**. Both lobbies list both players.
4. Start a TDM with 0 bots. Each window sees the other player move.
5. Shoot the other player. Their health drops or they die, and the kill feed matches in both windows.
6. Close window 2, reopen the preview link and rejoin the same code. It joins the running match.
7. Close window 1. Window 2 becomes host and the match keeps running.
8. Isolation: open the production site in a third window, **Play online**, and join the same room code. It must **not**
   find the preview room; it starts an empty room instead.
