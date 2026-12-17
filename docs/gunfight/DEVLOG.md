# Gunfight: development log

Branch `feature/gunfight`. Nothing here is merged into `main` or deployed to production.

## What it is

2v2 or 1v1, one life per round, no health regen. Both teams get the same random loadout, which changes every two rounds.
First team to six round wins takes the match. A round lasts 40 s. If both teams still have someone alive at the
end, 10 s of overtime starts with a capturable flag in the middle of the map. Capturing it (3 s, held while
contested) or wiping the other team wins. If overtime runs out, the team with more combined health wins, and level
health is a draw. Teams swap ends every two rounds. Friendly fire is off.

Map: **Saltworks**, an original compact map (52 × 52 m) of an abandoned salt works at dusk. It is mirror-symmetric
end to end and has three lanes: the pump house (close range, windows onto mid), the salt yard (open mid, low cover,
the flag under a broken conveyor gantry) and tank row (a 1.2 m raised dock, the map's only height). Each spawn bay is
closed off by a fence with three covered exits (behind the silo in the middle, and behind a baffle wall either
side), so nothing in one bay can see into the other. Blast barriers and sandbags give cover just outside.

## How it fits the existing game

**Rules engine: `src/d33_gf_rules.js` (`GFR`).** This is pure logic with no DOM and no game globals. It covers the
round state machine, overtime and capture, health tie-breaks, draws and trades, the loadout pool and its rotation,
spawn sides, forfeit after 20 s with a team gone, hit validation, and compact snapshots. The browser, the Cloudflare
room and the Node tests all run the same file.

**Client mode: `src/d34_gunfight.js`.** It wraps existing functions the same way `d16_gungame.js` does and reuses
the game's own systems instead of copying them: movement, weapons (`mkWepL`, `WEP`, attachments), recoil, aiming,
grenades, bots, the 3-2-1 countdown (`preT`), S&D spectating, the kill feed and scoring pops. Health, deaths, the
round state and the score only ever change through `gfApply()`, so offline and online run the same path.

- Offline (vs bots): the browser runs `GFR` itself on its own clock, with three bots (one team-mate, two enemies).
- Online: the room server runs `GFR` and is the referee. Each browser sends the hits it lands (the host sends its
  bots' hits) as claims. The server checks each claim and tells everyone the result.

**Map: `src/c21_saltworks.js`.** Built with the existing map helpers and registered through `PROTO_MAPS`, like
Forest, Mall and Meridian, so it does not appear in the normal map list. Lights are emissive boxes baked by
`lightsRecord`, so they cost nothing per frame. To add another Gunfight map, add its spawns and flag to
`GFR.MAPS` and register its generator in `PROTO_MAPS`. The server only needs the `GFR.MAPS` data.

**Server: `server/src/index.js`.** This was the one substantial architectural change. The room was a pure relay
and the host's browser ran all match rules, which a host could change. The brief asks for the server to be
authoritative over teams, timers, health, eliminations, loadouts, spawns, the objective, results and the score.
So the room now has a Gunfight referee that only switches on for Gunfight matches:

- `gfreq` (from the host only, after everyone is ready): the server assigns teams, picks the seed, loadouts and
  spawns, and starts the clock.
- `gh` hit claims: rejected if the round isn't live, the victim is already dead, it's a team-mate, the weapon isn't
  in this round's loadout, or the damage is over that weapon's per-hit cap. A token bucket also limits damage to
  the weapon's real fire rate. Melee and explosives have their own caps. A shooter who died up to 0.25 s earlier
  still lands shots already fired, so trades and draws happen fairly.
- Positions for the flag come from the movement messages the game already sends. You can only move yourself, and
  only the host moves bots.
- Reconnects: each browser tab sends a token. A player who drops is eliminated for that round and gets the same
  slot back on reconnect, and the game retries the connection on its own up to six times.
- Every other mode is relayed exactly as before.

## Files

New:
- `src/d33_gf_rules.js`: the rules engine.
- `src/d34_gunfight.js`: the mode, HUD, lobby, final screen and networking glue.
- `src/c21_saltworks.js`: the Saltworks map.
- `server/wrangler.gunfight.jsonc`: deploys the room code as a separate Worker for testing.
- `tests/gunfight/rules.test.mjs`: 22 rules tests.
- `tests/gunfight/server.test.mjs`: 11 referee tests.
- `tests/gunfight/room_harness.mjs`: runs the real room code in Node.
- `tests/gunfight/dev_server.mjs`: a local server with real WebSockets.
- `tests/gunfight/offline.py`: a full offline browser test.
- `tests/gunfight/online.py`: two browsers playing through the dev server.
- `tests/gunfight/map_audit.py`: map audit and z-fighting check.
- `docs/gunfight/DEVLOG.md`: this file.

Changed (kept as small as possible):
- `build.sh`: adds the three new `src/` files to the build order.
- `src/d3_net.js` (one line): `netConnect` sends a reconnect token (`&tok=`).
- `src/d27_spec.js` (one line): `specOn` includes Gunfight, so dead players spectate team-mates.
- `server/src/index.js`: the referee described above. The relay path is unchanged.
- `index.html`: rebuilt.

Not touched: `src/e1_viewmodel.js`, the sound, `wrangler.jsonc`, `vercel.json`, `deploy.sh`, production config,
and any secret keys.

## Likely merge conflicts with other sessions (CTF in particular)

- `build.sh` FILES line: any branch that adds a `src/` file edits the same line. Keep both sets of files when
  merging.
- `server/src/index.js`: only if another branch also changes the server. The Gunfight code is all in `gf*`
  methods plus a two-line hook in `webSocketMessage`, `fetch` and `left`.
- `src/d27_spec.js` `specOn`: if CTF also wants spectating, combine the two conditions.
- `src/d3_net.js` `netConnect` URL line.
- `index.html`: always rebuild it after merging (`./build.sh`) rather than merging it by hand.
- `MODE_CARDS` / `MCFG` / `MODE_NM`: Gunfight adds itself at runtime rather than editing those tables, so a CTF
  card added to the tables won't conflict.

## Testing it

Offline: pick GUNFIGHT on the Play menu (it shows Saltworks in place of the map cards) and press DEPLOY.

Online needs a server that has the referee. **The live server does not have it yet, and was not changed.** A room
on the live server shows "This server cannot run Gunfight yet". To test online without touching production:

1. Deploy the separate test Worker (one time, and again after server changes):
   `npx wrangler deploy -c server/wrangler.gunfight.jsonc`
   This makes `https://strike-zone-gunfight.<your-subdomain>.workers.dev` with its own rooms.
2. Open the Vercel preview with `?server=https://strike-zone-gunfight.<your-subdomain>.workers.dev` on the end.
   Only `workers.dev` and localhost addresses are accepted.
3. Create a room and pick Gunfight. Guests press READY UP, and the host starts.

Or test online entirely on your own computer: run `node tests/gunfight/dev_server.mjs 8787` and open
`http://localhost:8787/index.html?server=http://localhost:8787` in two windows.

Automated:
```
node tests/gunfight/rules.test.mjs
node tests/gunfight/server.test.mjs
python3 tests/gunfight/offline.py      # add --shots DIR for screenshots
python3 tests/gunfight/online.py
python3 tests/gunfight/map_audit.py
```
The existing suites still pass: `tests/smoke/*` (quickplay, multiplayer_input, hitbox, map_audit, center_dot, pov,
stairs_teleport, zfight, graphics), `tests/parity/parity.py` and `tests/drs.test.mjs`.

## Results (17 Dec 2026)

- Rules 22/22, referee 11/11, offline browser test passing (run twice; each run picks a different random
  loadout), online two-browser test passing, map audit clean (0 floating, 0 invisible, 0 ghosts, 0 z-fighting).
- Four full offline matches back to back: the JS heap did not grow (about 50 MB before forced GC, 20 MB after).
  The map was not rebuilt between matches (84 colliders throughout).
- Frame time on the same software-GL test machine, High preset, one scenario each: Saltworks (Gunfight, 4
  players) has a median of 106 ms and about 180 draw calls. Stackyard (TDM, 4 players) has a median of 138 ms and
  about 161 draw calls. Absolute numbers on this machine mean nothing. Saltworks is about 23% cheaper per frame
  than the smallest live map. 11.7k static triangles.

## Changes after the first playtest

- More cover at spawn: the bay fences and exits above. Before, about 41% of point pairs between the two bays could
  see each other, including straight 42 m lines between actual spawn points; now there are none (checked in
  `offline.py`).
- Fixed: the raised dock only had steps and a parapet at the south end, so the map wasn't symmetric. Its steps are
  now stair-marked so bots path onto it.

## Outstanding / next

- Deploy the test Worker and play online across real networks. The latency handling (favour-the-shooter claims
  and a 0.25 s trade window) has only run on localhost.
- 1v1 added (TEAM SIZE setting: 2V2 / 1V1). Offline it's you against one bot; online it needs one player per
  team, or bots fill the gap. Solo players spawn in the middle of their bay. 3v3 isn't exposed: the server clamps
  size to 1–3, but Saltworks has four spawn points per side and the HUD is laid out for two per team.
- Loadout pool balance: a first pass. It has no damage-changing attachments, so the server's damage caps hold.
  Worth a look in the planned weapon balance pass.
- Bots play Gunfight with the normal bot AI plus going for the flag in overtime. They don't play the flag
  smartly (they rush it).
- The final screen shows K / D / damage. Per-round stats beyond the result strip aren't recorded.
- `Black Ops One` / Google Fonts could not load in the test environment, so screenshots show fallback fonts. Real
  browsers load them.
- When the server change goes to production one day, it is backward compatible: old clients ignore the new
  `gfrdy` message, and the relay is unchanged.
