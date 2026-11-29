# Gameplay parity fixtures

`parity.py` drives the static frontend with a seeded `Math.random` and compares the results with
the goldens in `golden/`. A later patch that changes rendering, networking or structure must keep
these identical unless the change is intended, in which case rerun with `--update` and explain the
diff in the patch.

| fixture | what it records |
|---|---|
| `movement` | Player position, velocity and ground/crouch/slide state every 10 frames for walking and strafing, sprinting and jumping, crouch-sliding, running into a wall, climbing the hotel stairs on Ashfall, and a run down a street on Aegean. |
| `collision` | Per map: collider count and hash, a 1 m grid of `floorAt` heights (hash) and the number of blocked cells, spawn points, bomb sites, hardpoints, and `navPath` waypoint counts and lengths between spawn pairs. |
| `weapons` | Per weapon (default attachments): magazine, reserve, fire rate, damage, reload time, frame of the first shot, frame gaps between shots while the trigger is held (semi-automatic weapons are clicked every frame), frames to reload, and ammo afterwards. |
| `room_start` | For TDM on Aegean, S&D on Ashfall, FFA on Neon Block and Gun Game on Stackyard: the `start` message a host sends (keys, roster, spawn positions, game state keys), the host's players, the players a client builds from that message, and any position or team mismatch between them. Networking is stubbed; no relay is used. |

```
python3 tests/parity/parity.py              # compare (exit 1 on any difference)
python3 tests/parity/parity.py --only weapons
python3 tests/parity/parity.py --update     # rewrite goldens
```

Each run takes a few minutes on a 2-core machine with software WebGL.
