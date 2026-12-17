# Capture the Flag (Dec 2026)

All in `src/d35_ctf.js` (built before `f_main.js`), with small hooks in `f_main.js` (mode card, minimap, full map, waypoints, scoreboard), `e_render.js` (flag drawing) and `d26_endseq.js` (CAPS column, objective player).

- **Maps:** Ashfall (v6), Forest, Dead Mall, Aegean (`CTF_MAPS`). On other maps the mode card is greyed out. To add Meridian: add `meridian:1` to `CTF_MAPS` and its two base spots to `CTF_BASES`.
- **Bases** (`CTF_BASES`, by built map id, Ravens west / Vultures east): Ashfall ±45, 2 · Forest ±44, −6 · Mall ±44, 2 · Aegean (−58, 2) and (49, −1). Each one is checked as open floor with no collider within 0.6 m, and bots can path to it from both spawn ends.
- **Rules:** touch the enemy flag to take it, bring it to your base while your flag is home to capture. When the carrier dies, the flag drops. A team-mate touching a dropped flag sends it home, or it goes home on its own after the return time (default 30 s). The flag also goes home if it would drop off the map.
- **Defaults:** first to 3 captures, 10 min, 4 s respawn. All of these, plus the return time, scorestreaks and nuke, can be changed under GAME SETTINGS.
- **Spawns:** every spawn uses the 5 spawn points nearest your own flag (`CTF_NEAR`). On respawn it skips points within 35 m of the flag that have a living enemy within 30 m (`CTF_CLEAR`); if none are left, it uses the nearest ones anyway. The normal safety check picks among them. Spawn protection in CTF is 0.75 s (`CTF_PROT`; 2 s elsewhere). Aegean has 3 extra CTF-only spawns by the east flag (`CTF_SPAWNS`). Measured: median 7–9 m, max about 32 m from your flag.
- **Score:** capture +300, return +50, take +25, carrier kill +50, kill within 12 m of your flag +25.
- **Online:** the host runs the rules. The game state carries both flags (state, carrier, position, return timer), the last 8 events and each player's captures. Clients play the messages and their own score pops from the events, and don't replay old ones when they join mid-match. No server change was needed.
- **Bots:** in each team, 3 in 4 objective bots attack and 1 in 4 defends; non-objective bots attack.
  - Attackers go in waves (`CTF_WAVE`). They gather at a rally point 58% of the way to the enemy flag, and push together for 20 s once 2+ are there or after 15 s of waiting. During a push they keep moving toward the flag while they fight, using the cover path-following. A dropped enemy flag is grabbed straight away.
  - A carrier runs home while it fights. The two nearest bots go after a dropped own flag, and the defenders plus the two nearest chase an enemy carrier.
  - Bot-only check (9 bots, 3 min per map): flag action on 3 of 4 maps, 2 captures in 12 min. With 15 m spawn skipping, 2 s protection and no waves, there were no flag touches at all in 9 min.
