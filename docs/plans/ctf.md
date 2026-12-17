# Capture the Flag (Dec 2026)

All in `src/d33_ctf.js` (built before `f_main.js`), with small hooks in `f_main.js` (mode card, minimap, full map, waypoints, scoreboard), `e_render.js` (flag drawing) and `d26_endseq.js` (CAPS column, objective player).

- **Maps:** Ashfall (v6), Forest, Dead Mall, Aegean (`CTF_MAPS`). On other maps the mode card is greyed out. To add Meridian: add `meridian:1` to `CTF_MAPS` and its two base spots to `CTF_BASES`.
- **Bases** (`CTF_BASES`, by built map id, Ravens west / Vultures east): Ashfall ±45, 2 · Forest ±44, −6 · Mall ±44, 2 · Aegean (−58, 2) and (49, −1). Each one is checked as open floor with no collider within 0.6 m, and bots can path to it from both spawn ends.
- **Rules:** touch the enemy flag to take it, bring it to your base while your flag is home to capture. When the carrier dies, the flag drops. A team-mate touching a dropped flag sends it home, or it goes home on its own after the return time (default 30 s). The flag also goes home if it would drop off the map.
- **Defaults:** first to 3 captures, 10 min, 4 s respawn. All of these, plus the return time, scorestreaks and nuke, can be changed under GAME SETTINGS.
- **Spawns:** every spawn (first and respawn) uses the 5 spawn points nearest your own flag (`CTF_NEAR`), skipping any with a living enemy within 15 m (`CTF_CLEAR`); the normal safety check picks among them. Aegean has 3 extra CTF-only spawns by the east flag (`CTF_SPAWNS`). Measured: median 7.5–9.4 m from your flag on all four maps. Without the 15 m skip, bots never got a flag touch in 4 min (the whole team respawned on its flag with spawn protection).
- **Score:** capture +300, return +50, take +25, carrier kill +50, kill within 12 m of your flag +25.
- **Online:** the host runs the rules. The game state carries both flags (state, carrier, position, return timer), the last 8 events and each player's captures. Clients play the messages and their own score pops from the events, and don't replay old ones when they join mid-match. No server change was needed.
- **Bots:** in each team, about two thirds of the objective bots attack and one third defend. The non-objective bots attack or roam, 50/50.
  - A carrier runs home and keeps running while it fights, using the cover path-following.
  - The two nearest bots go after a dropped flag, and the defenders plus the two nearest chase an enemy carrier.
  - Attackers only break off to chase close, recent contacts.
  - Bot-only check, 3 min per map, 9 bots: flags were taken, dropped, returned and captured on all four maps (about 1–2 captures per 3 minutes).
